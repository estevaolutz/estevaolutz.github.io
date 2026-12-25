package br.lutz.treinadordepoker;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/** Treinador de Poker: as páginas vão dentro do aplicativo e abrem sem internet. */
public class MainActivity extends Activity {
  private static final String HOST = "appassets.androidplatform.net";
  private static final String RAIZ = "/treinador-de-poker/";
  private static final int MIC = 1, ARQ = 2;
  private static final int MAX = 20 * 1024 * 1024;
  private WebView web;
  private SpeechRecognizer voz;
  private boolean ouvindo, pronta;
  private ValueCallback<Uri[]> escolha;
  private String recebido;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    web = new WebView(this);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(100);
    web.setBackgroundColor(0xFF12151B);
    web.addJavascriptInterface(new Voz(), "AndroidVoz");
    web.setWebViewClient(new Paginas());
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
        if (escolha != null) escolha.onReceiveValue(null);
        escolha = cb;
        Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
        if (p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        try { startActivityForResult(i, ARQ); }
        catch (ActivityNotFoundException e) { escolha = null; return false; }
        return true;
      }
    });
    setContentView(web);
    if (b == null) receber(getIntent());
    web.loadUrl("https://" + HOST + RAIZ + "celular/");
  }

  /** Entrega os arquivos que vão dentro do aplicativo e manda os links de fora para o navegador. */
  private class Paginas extends WebViewClient {
    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
      Uri u = r.getUrl();
      if (!HOST.equals(u.getHost())) return null;
      String p = u.getPath() == null ? "" : u.getPath();
      Map<String, String> h = new HashMap<>();
      h.put("Cache-Control", "no-cache");
      try {
        if (!p.startsWith(RAIZ) || p.contains("..")) throw new IOException();
        p = p.substring(RAIZ.length());
        if (p.isEmpty() || p.endsWith("/")) p += "index.html";
        InputStream in = getAssets().open("site/" + p);
        String t = tipo(p);
        boolean txt = t.startsWith("text/") || t.contains("json");
        return new WebResourceResponse(t, txt ? "utf-8" : null, 200, "OK", h, in);
      } catch (IOException e) {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new ByteArrayInputStream(new byte[0]));
      }
    }
    @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
      Uri u = r.getUrl();
      if (HOST.equals(u.getHost())) return false;
      if ("https".equals(u.getScheme()) || "http".equals(u.getScheme()))
        try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { }
      return true;
    }
    @Override public void onPageFinished(WebView v, String u) { pronta = true; entregar(); }
  }

  private static String tipo(String p) {
    if (p.endsWith(".html")) return "text/html";
    if (p.endsWith(".js")) return "text/javascript";
    if (p.endsWith(".css")) return "text/css";
    if (p.endsWith(".wasm")) return "application/wasm";
    if (p.endsWith(".png")) return "image/png";
    if (p.endsWith(".webmanifest") || p.endsWith(".json")) return "application/json";
    return "text/plain";
  }

  /* ---- voz ---- */
  private class Voz {
    @JavascriptInterface public void iniciar() { runOnUiThread(new Runnable() { @Override public void run() { ouvir(); } }); }
    @JavascriptInterface public void parar() { runOnUiThread(new Runnable() { @Override public void run() { calar(); } }); }
  }

  private void ouvir() {
    if (ouvindo) return;
    if (!SpeechRecognizer.isRecognitionAvailable(this)) { avisar("erro", "sem-servico"); return; }
    if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
      requestPermissions(new String[] {Manifest.permission.RECORD_AUDIO}, MIC);
      return;
    }
    if (voz == null) {
      voz = SpeechRecognizer.createSpeechRecognizer(this);
      voz.setRecognitionListener(new Ouvinte());
    }
    Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
    i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
    i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "pt-BR");
    i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5);
    ouvindo = true;
    voz.startListening(i);
  }

  private void calar() {
    if (voz != null && ouvindo) voz.cancel();
    ouvindo = false;
  }

  private class Ouvinte implements RecognitionListener {
    @Override public void onResults(Bundle r) {
      if (!ouvindo) return;
      ouvindo = false;
      ArrayList<String> l = r.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
      if (l != null && !l.isEmpty()) chamar("vozNativa", "\"texto\"," + new JSONArray(l));
      avisar("fim", "");
    }
    @Override public void onError(int e) {
      if (!ouvindo) return;
      ouvindo = false;
      avisar("erro", e == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS ? "not-allowed"
          : e == SpeechRecognizer.ERROR_NETWORK || e == SpeechRecognizer.ERROR_NETWORK_TIMEOUT || e == SpeechRecognizer.ERROR_SERVER ? "network"
          : e == 12 || e == 13 ? "sem-portugues" : "no-speech");
      avisar("fim", "");
    }
    @Override public void onReadyForSpeech(Bundle b) { }
    @Override public void onBeginningOfSpeech() { }
    @Override public void onRmsChanged(float v) { }
    @Override public void onBufferReceived(byte[] b) { }
    @Override public void onEndOfSpeech() { }
    @Override public void onPartialResults(Bundle b) { }
    @Override public void onEvent(int t, Bundle b) { }
  }

  private void avisar(String t, String x) { chamar("vozNativa", JSONObject.quote(t) + "," + JSONObject.quote(x)); }
  private void chamar(String f, String args) { if (web != null) web.evaluateJavascript("window." + f + "&&" + f + "(" + args + ")", null); }

  @Override public void onRequestPermissionsResult(int q, String[] p, int[] r) {
    if (q != MIC) return;
    if (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED) { ouvindo = false; ouvir(); }
    else { avisar("erro", "not-allowed"); avisar("fim", ""); }
  }

  /* ---- histórico de mãos vindo de outro aplicativo ---- */
  private void receber(Intent i) {
    if (i == null || !Intent.ACTION_SEND.equals(i.getAction())) return;
    Uri u = i.getParcelableExtra(Intent.EXTRA_STREAM);
    String t = i.getStringExtra(Intent.EXTRA_TEXT);
    if (u != null && "content".equals(u.getScheme())) {
      try (InputStream in = getContentResolver().openInputStream(u)) {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] b = new byte[65536]; int n;
        while (in != null && (n = in.read(b)) > 0 && o.size() < MAX) o.write(b, 0, n);
        t = o.toString("UTF-8");
      } catch (IOException | SecurityException e) { }
    }
    recebido = t;
    entregar();
  }

  private void entregar() {
    if (!pronta || recebido == null) return;
    chamar("maosNativas", JSONObject.quote(recebido));
    recebido = null;
  }

  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); receber(i); }

  @Override protected void onActivityResult(int q, int r, Intent d) {
    super.onActivityResult(q, r, d);
    if (q != ARQ || escolha == null) return;
    Uri[] l = null;
    if (r == RESULT_OK && d != null) {
      if (d.getClipData() != null) {
        l = new Uri[d.getClipData().getItemCount()];
        for (int k = 0; k < l.length; k++) l[k] = d.getClipData().getItemAt(k).getUri();
      } else if (d.getData() != null) l = new Uri[] {d.getData()};
    }
    escolha.onReceiveValue(l);
    escolha = null;
  }

  /** Voltar fecha a folha aberta, depois volta à mesa, depois sai. */
  @Override public void onBackPressed() {
    web.evaluateJavascript("(window.voltarApp&&window.voltarApp())?'1':'0'", new ValueCallback<String>() {
      @Override public void onReceiveValue(String v) { if (v == null || !v.contains("1")) moveTaskToBack(true); }
    });
  }

  @Override protected void onPause() { calar(); web.onPause(); super.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onDestroy() { if (voz != null) voz.destroy(); web.destroy(); web = null; super.onDestroy(); }
}
