import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

export function touchFeedback(kind: 'select' | 'place' | 'note' | 'error' | 'finish') {
  if (Capacitor.isNativePlatform()) {
    const action = kind === 'error' || kind === 'finish'
      ? Haptics.notification({ type: kind === 'error' ? NotificationType.Error : NotificationType.Success })
      : Haptics.impact({ style: kind === 'place' ? ImpactStyle.Medium : ImpactStyle.Light });
    void action.catch(() => {});
  } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator && kind === 'error') {
    navigator.vibrate(35);
  }
}
