package app.labour;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.util.AtomicFile;
import android.util.Base64;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

/** ऐप का पन्ना APK के अंदर ही है। WebView कोई बाहरी पन्ना नहीं खोलता, इसलिए Native सिर्फ़ अपने कोड को मिलता है। */
public class MainActivity extends Activity {
  private static final String ORIGIN = "https://labour.invalid/";
  private static final int LOCATION = 1, PICK = 2, CREATE = 3;
  private WebView web;
  private GeolocationPermissions.Callback geo;
  private String geoOrigin;
  private ValueCallback<Uri[]> picked;
  private byte[] pending;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    web = new WebView(this);
    setContentView(web);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setGeolocationEnabled(true);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(100);
    web.addJavascriptInterface(new Bridge(), "Native");
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return outside(Uri.parse(url)); }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
            || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED) { cb.invoke(origin, true, false); return; }
        geo = cb; geoOrigin = origin;
        requestPermissions(new String[] { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }, LOCATION);
      }
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
        if (picked != null) picked.onReceiveValue(null);
        picked = cb;
        try { startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), PICK); }
        catch (ActivityNotFoundException e) { picked = null; return false; }
        return true;
      }
    });
    web.loadDataWithBaseURL(ORIGIN, asset("index.html"), "text/html", "utf-8", ORIGIN);
  }

  private boolean outside(Uri u) {
    if (!"https".equals(u.getScheme())) return true;
    try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { toast("इसे खोलने वाला ऐप नहीं मिला"); }
    return true;
  }

  @Override public void onRequestPermissionsResult(int code, String[] names, int[] got) {
    if (code != LOCATION || geo == null) return;
    boolean ok = false;
    for (int g : got) ok |= g == PackageManager.PERMISSION_GRANTED;
    geo.invoke(geoOrigin, ok, false);
    geo = null;
  }

  @Override protected void onActivityResult(int code, int result, Intent data) {
    Uri u = result == RESULT_OK && data != null ? data.getData() : null;
    if (code == PICK && picked != null) { picked.onReceiveValue(u == null ? null : new Uri[] { u }); picked = null; }
    if (code == CREATE && pending != null) {
      if (u != null) try { write(u, pending); toast("फ़ाइल सेव हो गई"); } catch (IOException e) { toast("फ़ाइल सेव नहीं हुई"); }
      pending = null;
    }
  }

  @Override public void onBackPressed() {
    web.evaluateJavascript("!!(window.APP&&APP.back())", new ValueCallback<String>() {
      @Override public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); }
    });
  }

  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

  private void write(Uri u, byte[] b) throws IOException {
    OutputStream o = getContentResolver().openOutputStream(u);
    if (o == null) throw new IOException("no stream");
    try { o.write(b); } finally { o.close(); }
  }
  private void toast(String t) { Toast.makeText(this, t, Toast.LENGTH_LONG).show(); }
  private static String read(InputStream in) throws IOException {
    ByteArrayOutputStream o = new ByteArrayOutputStream();
    byte[] b = new byte[16384];
    try { for (int n; (n = in.read(b)) > 0; ) o.write(b, 0, n); } finally { in.close(); }
    return o.toString("UTF-8");
  }
  private String asset(String n) { try { return read(getAssets().open(n)); } catch (IOException e) { throw new RuntimeException(e); } }

  private void deliver(String name, byte[] b) {
    String type = name.endsWith(".xlsx") ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" : "application/octet-stream";
    if (Build.VERSION.SDK_INT < 29) {
      pending = b;
      startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type).putExtra(Intent.EXTRA_TITLE, name), CREATE);
      return;
    }
    try {
      ContentValues v = new ContentValues();
      v.put("_display_name", name);
      v.put("mime_type", type);
      Uri u = getContentResolver().insert(Uri.parse("content://media/external/downloads"), v);
      if (u == null) throw new IOException("no uri");
      write(u, b);
      toast("Downloads में सेव हो गई: " + name);
      Intent send = new Intent(Intent.ACTION_SEND).setType(type).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
      send.setClipData(android.content.ClipData.newRawUri(name, u));
      startActivity(Intent.createChooser(send, name));
    } catch (Exception e) { toast("फ़ाइल सेव नहीं हुई"); }
  }

  private class Bridge {
    private final AtomicFile file = new AtomicFile(new File(getFilesDir(), "data.json"));
    @JavascriptInterface public synchronized String readData() {
      if (!file.getBaseFile().exists() && !new File(getFilesDir(), "data.json.bak").exists()) return "";
      try { return read(file.openRead()); } catch (IOException e) { return "ERROR"; }
    }
    @JavascriptInterface public synchronized boolean writeData(String t) {
      FileOutputStream o = null;
      try { o = file.startWrite(); o.write(t.getBytes("UTF-8")); file.finishWrite(o); return true; }
      catch (IOException e) { if (o != null) file.failWrite(o); return false; }
    }
    @JavascriptInterface public void saveFile(final String name, String b64) {
      final byte[] b = Base64.decode(b64, Base64.DEFAULT);
      runOnUiThread(new Runnable() { @Override public void run() { deliver(name, b); } });
    }
    /* SMS ऐप मैसेज लिखा हुआ खोलता है। ऐप खुद SMS नहीं भेजता, इसलिए SMS की अनुमति भी नहीं माँगता। */
    @JavascriptInterface public void sms(final String to, final String text) {
      runOnUiThread(new Runnable() { @Override public void run() {
        try { startActivity(new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:+" + to)).putExtra("sms_body", text)); }
        catch (ActivityNotFoundException e) { toast("SMS ऐप नहीं मिला"); }
      } });
    }
    @JavascriptInterface public void print() {
      runOnUiThread(new Runnable() { @Override public void run() {
        ((PrintManager) getSystemService(PRINT_SERVICE)).print("bill", web.createPrintDocumentAdapter("bill"), new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build());
      } });
    }
  }
}
