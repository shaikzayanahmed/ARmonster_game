"""Adds get_scan_frame() to the pinned godot_arcore sources. Run from the plugin checkout."""
import pathlib
import sys

here = pathlib.Path(__file__).parent
cpp = pathlib.Path("plugin/src/main/cpp")


def insert_after(name, anchor, text):
    path = cpp / name
    source = path.read_text()
    if source.count(anchor) != 1:
        sys.exit(f"{name}: expected exactly one {anchor!r}")
    path.write_text(source.replace(anchor, anchor + text))


insert_after("arcore_interface.h", "godot::Dictionary hit_test_plane(float p_screen_x, float p_screen_y);",
             "\n\tgodot::Dictionary get_scan_frame();")
insert_after("arcore_interface.cpp", "void ARCoreInterface::_bind_methods() {",
             '\n\tClassDB::bind_method(D_METHOD("get_scan_frame"), &ARCoreInterface::get_scan_frame);')
with (cpp / "arcore_interface.cpp").open("a") as out:
    out.write((here / "scan_frame.cpp").read_text())
