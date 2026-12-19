import React, { useCallback, useMemo, useRef } from 'react';
import { WebView } from 'react-native-webview';

// Native: model HTML loads from the production web origin (like BlogFrame).
// Theme and the aarambhLock hook are driven by injected JS; locked condition
// taps and progress updates come back via postMessage. Saved progress is
// written into the WebView's localStorage before the page scripts run.
const BASE_URL = 'https://aarambhstudy.in';

export default function ModelFrame({
  id,
  file,
  isDark,
  unlocked,
  paidUnlocked = false,
  onLockedFeature,
  onProgress,
  seed,
  settingsTick = 0,
}) {
  const ref = useRef(null);

  // Runs before the lab's own scripts: restores saved localStorage keys so the
  // lab reads them on first load.
  const seedScript = useMemo(() => {
    const json = JSON.stringify(seed && typeof seed === 'object' ? seed : {});
    return `(function(){try{var s=${json};Object.keys(s).forEach(function(k){try{if(s[k]!=null)localStorage.setItem(k,s[k]);}catch(e){}});}catch(e){}})(); true;`;
  }, [seed]);

  // `file` lets a model serve a differently-named HTML (e.g. a v2) while keeping its
  // id/route/saved-state stable; falls back to the id when not set.
  const labFile = file || id;

  // Remount the WebView when the seed or lab file changes so the before-content script re-runs.
  const webKey = useMemo(() => `${labFile}:${seedScript.length}`, [labFile, seedScript]);

  const themeScript = `(function(){try{
    document.documentElement.setAttribute('data-theme', ${JSON.stringify(isDark ? 'dark' : 'light')});
    window.dispatchEvent(new Event('resize'));
    if (window.aarambhLock) window.aarambhLock(${unlocked ? 'true' : 'false'}, function(name, info){
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'locked', name: name, info: info || null }));
    }, ${paidUnlocked ? 'true' : 'false'});
  }catch(e){}})(); true;`;

  React.useEffect(() => {
    ref.current?.injectJavaScript(themeScript);
  }, [themeScript]);

  React.useEffect(() => {
    if (settingsTick) ref.current?.injectJavaScript('window.aarambhSettings && window.aarambhSettings(); true;');
  }, [settingsTick]);

  const onMessage = useCallback(
    (e) => {
      try {
        const msg = JSON.parse(e.nativeEvent.data);
        if (msg.type === 'locked') onLockedFeature?.(msg.name, msg.info);
        else if (msg.source === 'aarambh-lab' && msg.type === 'progress') onProgress?.(msg);
      } catch {
        // ignore non-JSON messages
      }
    },
    [onLockedFeature, onProgress]
  );

  return (
    <WebView
      key={webKey}
      ref={ref}
      source={{ uri: `${BASE_URL}/labs/${labFile}.html` }}
      style={{ flex: 1 }}
      originWhitelist={['*']}
      javaScriptEnabled
      domStorageEnabled
      mediaPlaybackRequiresUserAction={false}
      injectedJavaScriptBeforeContentLoaded={seedScript}
      onLoadEnd={() => ref.current?.injectJavaScript(themeScript)}
      onMessage={onMessage}
    />
  );
}
