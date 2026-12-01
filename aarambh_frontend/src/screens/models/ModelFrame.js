import React, { useCallback, useEffect, useRef } from 'react';
import { WebView } from 'react-native-webview';

// Native: model HTML loads from the production web origin (like BlogFrame).
// Theme and the ECG Lab's aarambhLock hook are driven by injected JS; locked
// condition taps come back via postMessage.
const BASE_URL = 'https://aarambhstudy.in';

export default function ModelFrame({ id, isDark, unlocked, onLockedFeature, settingsTick = 0 }) {
  const ref = useRef(null);

  // Header gear: each tick toggles the model's own settings dropdown.
  useEffect(() => {
    if (settingsTick) ref.current?.injectJavaScript('window.aarambhSettings && window.aarambhSettings(); true;');
  }, [settingsTick]);

  const script = `(function(){try{
    document.documentElement.setAttribute('data-theme', ${JSON.stringify(isDark ? 'dark' : 'light')});
    window.dispatchEvent(new Event('resize'));
    if (window.aarambhLock) window.aarambhLock(${unlocked ? 'true' : 'false'}, function(name, info){
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'locked', name: name, info: info || null }));
    });
  }catch(e){}})(); true;`;

  useEffect(() => {
    ref.current?.injectJavaScript(script);
  }, [script]);

  const onMessage = useCallback(
    (e) => {
      try {
        const msg = JSON.parse(e.nativeEvent.data);
        if (msg.type === 'locked') onLockedFeature?.(msg.name, msg.info);
      } catch {
        // ignore non-JSON messages
      }
    },
    [onLockedFeature]
  );

  return (
    <WebView
      ref={ref}
      source={{ uri: `${BASE_URL}/models/${id}.html` }}
      style={{ flex: 1 }}
      originWhitelist={['*']}
      javaScriptEnabled
      domStorageEnabled
      mediaPlaybackRequiresUserAction={false}
      onLoadEnd={() => ref.current?.injectJavaScript(script)}
      onMessage={onMessage}
    />
  );
}
