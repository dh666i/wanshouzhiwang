package cn.chichi.wanshouzhiwang;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;

public final class StageActivity extends Activity {
    private static final String ROOT = "https://appassets.androidplatform.net/";
    private static final String HOME = ROOT + "index.html";
    private static final int IMPORT_ZIP = 731;
    private WebView stage;
    private ValueCallback<Uri[]> pending;

    // The virtual origin is served entirely from the APK. No Internet permission.
    private static final class LocalStage extends WebViewClient {
        private final AssetManager assets;
        LocalStage(AssetManager assets) { this.assets = assets; }

        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
            return !req.isForMainFrame() || !HOME.equals(req.getUrl().toString());
        }
        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
            String url = req.getUrl().toString();
            if ("GET".equals(req.getMethod()) && url.startsWith(ROOT)) {
                String path = url.substring(ROOT.length());
                String mime;
                switch (path) {
                    case "index.html": mime = "text/html"; break;
                    case "style.css": mime = "text/css"; break;
                    case "boot.js":
                    case "stage.js": mime = "text/javascript"; break;
                    case "media/title.webp": mime = "image/webp"; break;
                    case "media/appreciation.png":
                    case "media/douyin.png":
                    case "media/wechat.png": mime = "image/png"; break;
                    default: return missing();
                }
                try {
                    return new WebResourceResponse(mime, mime.startsWith("text/") ? "UTF-8" : null,
                        200, "OK", Collections.singletonMap("Cache-Control", "no-store"), assets.open(path));
                } catch (IOException ignored) { return missing(); }
            }
            return missing();
        }
        private static WebResourceResponse missing() {
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
        }
    }

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        stage = new WebView(this);
        stage.setBackgroundColor(Color.BLACK);
        WebSettings settings = stage.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setBlockNetworkLoads(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        stage.setWebViewClient(new LocalStage(getAssets()));
        stage.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                                        FileChooserParams params) {
                if (pending != null || !HOME.equals(view.getUrl())) {
                    callback.onReceiveValue(null);
                    return true;
                }
                pending = callback;
                // Some document providers identify ZIP64 files as generic binary data.
                Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")
                    .putExtra(Intent.EXTRA_ALLOW_MULTIPLE, false)
                    .putExtra(Intent.EXTRA_LOCAL_ONLY, true)
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                try {
                    startActivityForResult(pick, IMPORT_ZIP);
                } catch (ActivityNotFoundException e) {
                    resolvePicker(null);
                    Toast.makeText(StageActivity.this, "系统文件选择器不可用", Toast.LENGTH_LONG).show();
                }
                return true;
            }
        });
        setContentView(stage);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        }
        fullscreen();
        stage.loadUrl(HOME);
    }

    private void resolvePicker(Uri uri) {
        ValueCallback<Uri[]> callback = pending;
        pending = null;
        if (callback != null) {
            callback.onReceiveValue(uri != null && "content".equals(uri.getScheme())
                ? new Uri[]{uri} : null);
        }
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != IMPORT_ZIP) return;
        Uri file = null;
        if (result == RESULT_OK && data != null) {
            file = data.getData();
            if (file == null && data.getClipData() != null && data.getClipData().getItemCount() == 1) {
                file = data.getClipData().getItemAt(0).getUri();
            }
        }
        resolvePicker(file);
    }

    @SuppressWarnings("deprecation")
    private void fullscreen() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController controls = getWindow().getInsetsController();
            if (controls != null) {
                controls.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                controls.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
        }
    }

    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) fullscreen();
    }

    private void back() {
        if (stage != null) stage.evaluateJavascript("window.concert?.back() === true", handled -> {
            if (!"true".equals(handled) && !isFinishing() && !isDestroyed()) finish();
        });
    }
    @Override public void onBackPressed() { back(); }

    @Override protected void onPause() {
        stage.evaluateJavascript("window.concert?.suspend()", null);
        stage.onPause();
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        stage.onResume();
    }
    @Override protected void onDestroy() {
        resolvePicker(null);
        setContentView(new View(this));
        stage.destroy();
        stage = null;
        super.onDestroy();
    }
}
