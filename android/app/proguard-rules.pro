# tgfx 0.4.0 looks up this overload by name through JNI to wake its renderer.
-keepclassmembers class com.margelo.nitro.tgfx.TgfxRenderTarget {
    void requestRender();
}
