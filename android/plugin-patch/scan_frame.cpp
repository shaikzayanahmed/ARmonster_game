
// ---- Added by Rift Duel: one depth reading plus the matching camera picture. ----
Dictionary ARCoreInterface::get_scan_frame() {
	Dictionary result;
	if (m_ar_session == nullptr || m_ar_frame == nullptr || !m_enable_depth_estimation) {
		return result;
	}

	ArCamera *camera = nullptr;
	ArFrame_acquireCamera(m_ar_session, m_ar_frame, &camera);
	ArTrackingState tracking = AR_TRACKING_STATE_STOPPED;
	ArCamera_getTrackingState(m_ar_session, camera, &tracking);

	ArImage *depth = nullptr;
	ArImage *picture = nullptr;
	if (tracking == AR_TRACKING_STATE_TRACKING &&
			ArFrame_acquireDepthImage16Bits(m_ar_session, m_ar_frame, &depth) == AR_SUCCESS &&
			ArFrame_acquireCameraImage(m_ar_session, m_ar_frame, &picture) == AR_SUCCESS) {
		// Depth: millimetres, copied without the row padding.
		int32_t dw = 0, dh = 0, stride = 0, length = 0;
		const uint8_t *data = nullptr;
		ArImage_getWidth(m_ar_session, depth, &dw);
		ArImage_getHeight(m_ar_session, depth, &dh);
		ArImage_getPlaneRowStride(m_ar_session, depth, 0, &stride);
		ArImage_getPlaneData(m_ar_session, depth, 0, &data, &length);

		// Picture: YUV to RGB.
		int32_t pw = 0, ph = 0;
		const uint8_t *plane[3] = { nullptr, nullptr, nullptr };
		int32_t row[3] = { 0, 0, 0 };
		int32_t step[3] = { 0, 0, 0 };
		ArImage_getWidth(m_ar_session, picture, &pw);
		ArImage_getHeight(m_ar_session, picture, &ph);
		for (int i = 0; i < 3; ++i) {
			int32_t size = 0;
			ArImage_getPlaneData(m_ar_session, picture, i, &plane[i], &size);
			ArImage_getPlaneRowStride(m_ar_session, picture, i, &row[i]);
			ArImage_getPlanePixelStride(m_ar_session, picture, i, &step[i]);
		}

		if (data != nullptr && plane[0] != nullptr && plane[1] != nullptr && plane[2] != nullptr) {
			PackedByteArray depth_bytes;
			depth_bytes.resize(dw * dh * 2);
			uint8_t *out = depth_bytes.ptrw();
			for (int y = 0; y < dh; ++y) {
				memcpy(out + y * dw * 2, data + y * stride, dw * 2);
			}

			// Keep pictures near 640 wide, so that 48 of them fit in one texture.
			const int skip = pw > 700 ? 2 : 1;
			const int cw = pw / skip, ch = ph / skip;
			PackedByteArray color;
			color.resize(cw * ch * 3);
			uint8_t *rgb = color.ptrw();
			auto clamp = [](int v) { return static_cast<uint8_t>(v < 0 ? 0 : (v > 255 ? 255 : v)); };
			for (int y = 0; y < ch; ++y) {
				for (int x = 0; x < cw; ++x) {
					const int luma = plane[0][y * skip * row[0] + x * skip * step[0]];
					const int u = plane[1][(y * skip / 2) * row[1] + (x * skip / 2) * step[1]] - 128;
					const int v = plane[2][(y * skip / 2) * row[2] + (x * skip / 2) * step[2]] - 128;
					*rgb++ = clamp(luma + ((359 * v) >> 8));
					*rgb++ = clamp(luma - ((88 * u + 183 * v) >> 8));
					*rgb++ = clamp(luma + ((454 * u) >> 8));
				}
			}

			// Lens numbers: the depth image shares the texture's view, the picture has its own.
			ArCameraIntrinsics *lens = nullptr;
			ArCameraIntrinsics_create(m_ar_session, &lens);
			float fx = 0, fy = 0, cx = 0, cy = 0;
			int32_t w = 1, h = 1;

			ArCamera_getTextureIntrinsics(m_ar_session, camera, lens);
			ArCameraIntrinsics_getFocalLength(m_ar_session, lens, &fx, &fy);
			ArCameraIntrinsics_getPrincipalPoint(m_ar_session, lens, &cx, &cy);
			ArCameraIntrinsics_getImageDimensions(m_ar_session, lens, &w, &h);
			result["depth_focal"] = Vector2(fx * dw / w, fy * dh / h);
			result["depth_center"] = Vector2(cx * dw / w, cy * dh / h);

			ArCamera_getImageIntrinsics(m_ar_session, camera, lens);
			ArCameraIntrinsics_getFocalLength(m_ar_session, lens, &fx, &fy);
			ArCameraIntrinsics_getPrincipalPoint(m_ar_session, lens, &cx, &cy);
			result["color_focal"] = Vector2(fx / skip, fy / skip);
			result["color_center"] = Vector2(cx / skip, cy / skip);
			ArCameraIntrinsics_destroy(lens);

			// Where the sensor is (not rotated for the screen, to match the images).
			ArPose *pose = nullptr;
			ArPose_create(m_ar_session, nullptr, &pose);
			ArCamera_getPose(m_ar_session, camera, pose);
			float matrix[16];
			ArPose_getMatrix(m_ar_session, pose, matrix);
			ArPose_destroy(pose);
			result["pose"] = to_godot_transform(matrix);

			result["depth"] = depth_bytes;
			result["depth_size"] = Vector2i(dw, dh);
			result["color"] = color;
			result["color_size"] = Vector2i(cw, ch);
		}
	}

	if (depth != nullptr) {
		ArImage_release(depth);
	}
	if (picture != nullptr) {
		ArImage_release(picture);
	}
	ArCamera_release(camera);
	return result;
}
