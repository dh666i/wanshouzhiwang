package cn.chichi.wanshouzhiwang.tests;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Intent;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.ViewGroup;
import android.webkit.WebView;

import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.TimeUnit;

// Separate instrumentation APK. Never bundled with the application.
public final class StageSmoke extends Instrumentation {
    private WebView stage;

    @Override public void onCreate(Bundle args) {
        super.onCreate(args);
        start();
    }

    private String js(String source) throws Exception {
        ArrayBlockingQueue<String> answer = new ArrayBlockingQueue<>(1);
        runOnMainSync(() -> stage.evaluateJavascript(source, answer::offer));
        String result = answer.poll(210, TimeUnit.SECONDS);
        if (result == null) throw new AssertionError("WebView timeout at " + source);
        return result;
    }

    private void waitFor(String condition, int seconds) throws Exception {
        long end = SystemClock.elapsedRealtime() + seconds * 1000L;
        String previous = "";
        do {
            if (js(condition).equals("true")) return;
            if (js("!!document.querySelector('#boot.failed')").equals("true")) break;
            String progress = js("[location.href,document.title,document.getElementById('bootPhase')?.textContent,innerWidth,innerHeight]");
            if (!previous.equals(progress)) {
                previous = progress;
                Bundle status = new Bundle();
                status.putString("progress", progress);
                sendStatus(1, status);
            }
            SystemClock.sleep(1200);
        } while (SystemClock.elapsedRealtime() < end);
        throw new AssertionError(condition + " at " + js("[location.href,document.title," +
            "document.getElementById('bootPhase')?.textContent,innerWidth,innerHeight]"));
    }

    @Override public void onStart() {
        Bundle result = new Bundle();
        try {
            String id = "cn.chichi.wanshouzhiwang";
            Activity app = startActivitySync(new Intent(Intent.ACTION_MAIN).setClassName(id, id+".StageActivity")
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            runOnMainSync(() -> stage = (WebView)((ViewGroup)app.findViewById(android.R.id.content)).getChildAt(0));
            waitFor("!!window.concert && !document.getElementById('boot') && innerWidth>innerHeight", 360);
            js("document.getElementById('packButton').click()");
            waitFor("!!document.querySelector('#pack[open]')", 15);
            js("document.getElementById('packBack').click()");
            js("document.querySelector('[data-do=enter]').click()");
            waitFor("document.getElementById('scrub').valueAsNumber>.1", 60);
            js("document.querySelector('header [data-do=list]').click()");
            waitFor("document.querySelectorAll('button[data-part]').length===36", 15);
            result.putString("stage", "PASS offline WebView, landscape, import panel, playback clock, 36 parts");
            finish(Activity.RESULT_OK, result);
        } catch (Throwable failure) {
            result.putString("stage", "FAIL " + failure);
            finish(Activity.RESULT_CANCELED, result);
        }
    }
}
