package br.lutz.patrulhaneon;

import android.app.Activity;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Patrulha Neon: o jogo (assets/index.html) numa WebView em tela cheia, sem internet. */
public class MainActivity extends Activity {
  private WebView web;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON | WindowManager.LayoutParams.FLAG_FULLSCREEN);
    web = new WebView(this);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(true);
    web.setBackgroundColor(0xFF000000);
    web.setWebViewClient(new WebViewClient());
    web.setWebChromeClient(new WebChromeClient());
    setContentView(web);
    hideBars();
    web.loadUrl("file:///android_asset/index.html");
    web.requestFocus();
  }

  private void hideBars() {
    web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
        | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
  }

  @Override public void onWindowFocusChanged(boolean hasFocus) {
    super.onWindowFocusChanged(hasFocus);
    if (hasFocus) hideBars();
  }

  /** Voltar do controle remoto: pausa / volta ao menu; no menu, fecha o app. */
  @Override public void onBackPressed() {
    web.evaluateJavascript("(window.voltarApp&&window.voltarApp())?'1':'0'", new ValueCallback<String>() {
      @Override public void onReceiveValue(String v) {
        if (v == null || !v.contains("1")) finish();
      }
    });
  }

  @Override protected void onPause() {
    web.evaluateJavascript("window.pausarApp&&window.pausarApp()", null);
    web.onPause();
    super.onPause();
  }

  @Override protected void onResume() {
    super.onResume();
    web.onResume();
    hideBars();
  }
}
