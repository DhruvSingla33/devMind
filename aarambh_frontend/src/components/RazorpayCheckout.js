import React, { useEffect, useRef } from 'react';
import { Modal, Platform, StyleSheet, View } from 'react-native';

// Razorpay Checkout.
// Native: renders checkout.js inside a WebView. Web: loads checkout.js into the page.
// Props: order (response of POST /payments/orders or /payments/pro/orders),
//        onSuccess(response), onDismiss(), onFailure(message),
//        allMethods (default false → UPI-only; true → UPI, cards, netbanking, …)

const buildOptions = (order, allMethods) => {
  const options = {
    key: order.keyId,
    order_id: order.orderId,
    amount: order.amount,
    currency: order.currency,
    name: 'Aarambh',
    description: order.description || order.batch?.title || 'Purchase',
    prefill: order.prefill || {},
    theme: { color: '#4F46E5' },
  };
  // Default: restrict Checkout to UPI. When allMethods is set we leave the
  // config off so Razorpay shows every method enabled on the account.
  if (!allMethods) {
    options.config = {
      display: {
        blocks: {
          upi: { name: 'Pay via UPI', instruments: [{ method: 'upi' }] },
        },
        sequence: ['block.upi'],
        preferences: { show_default_blocks: false },
      },
    };
  }
  return options;
};

const CHECKOUT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

function WebCheckout({ order, onSuccess, onDismiss, onFailure, allMethods }) {
  const handlers = useRef({ onSuccess, onDismiss, onFailure });
  handlers.current = { onSuccess, onDismiss, onFailure };

  useEffect(() => {
    if (!order) return undefined;
    let cancelled = false;

    const open = () => {
      if (cancelled) return;
      const rzp = new window.Razorpay({
        ...buildOptions(order, allMethods),
        handler: (response) => handlers.current.onSuccess(response),
        modal: { ondismiss: () => handlers.current.onDismiss() },
      });
      rzp.on('payment.failed', (res) =>
        handlers.current.onFailure(res?.error?.description || 'Payment failed')
      );
      rzp.open();
    };

    if (window.Razorpay) {
      open();
    } else {
      const script = document.createElement('script');
      script.src = CHECKOUT_SRC;
      script.onload = open;
      script.onerror = () => handlers.current.onFailure('Could not load payment page');
      document.body.appendChild(script);
    }
    return () => {
      cancelled = true;
    };
  }, [order]);

  return null;
}

function NativeCheckout({ order, onSuccess, onDismiss, onFailure, allMethods }) {
  // Lazy require so the web bundle never touches react-native-webview.
  const { WebView } = require('react-native-webview');
  if (!order) return null;

  const html = `<!doctype html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1" />
<script src="${CHECKOUT_SRC}"></script></head><body>
<script>
  function send(type, data) { window.ReactNativeWebView.postMessage(JSON.stringify({ type: type, data: data })); }
  var options = ${JSON.stringify(buildOptions(order, allMethods))};
  options.handler = function (r) { send('success', r); };
  options.modal = { ondismiss: function () { send('dismiss'); } };
  var rzp = new Razorpay(options);
  rzp.on('payment.failed', function (r) { send('failed', r && r.error ? r.error.description : 'Payment failed'); });
  rzp.open();
</script></body></html>`;

  const handleMessage = (event) => {
    let msg;
    try {
      msg = JSON.parse(event.nativeEvent.data);
    } catch {
      return;
    }
    if (msg.type === 'success') onSuccess(msg.data);
    else if (msg.type === 'dismiss') onDismiss();
    else if (msg.type === 'failed') onFailure(msg.data);
  };

  return (
    <Modal visible animationType="slide" onRequestClose={onDismiss}>
      <View style={styles.container}>
        <WebView
          originWhitelist={['*']}
          source={{ html, baseUrl: 'https://checkout.razorpay.com' }}
          onMessage={handleMessage}
          javaScriptEnabled
          domStorageEnabled
          setSupportMultipleWindows={false}
          // Let UPI intents (upi://, tez://, phonepe://, paytmmp://) open the installed app.
          onShouldStartLoadWithRequest={(req) => {
            if (/^(https?|about|data|blob):/i.test(req.url)) return true;
            require('react-native').Linking.openURL(req.url).catch(() => {});
            return false;
          }}
        />
      </View>
    </Modal>
  );
}

export default function RazorpayCheckout(props) {
  return Platform.OS === 'web' ? <WebCheckout {...props} /> : <NativeCheckout {...props} />;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
});
