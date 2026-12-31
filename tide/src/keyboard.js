import React from 'react';
import {
  KeyboardAvoidingView as RNKeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
} from 'react-native';

let KC = null;
try {
  KC = require('react-native-keyboard-controller');
} catch {
  KC = null;
}

export function KeyboardProvider({ children }) {
  if (KC && typeof KC.KeyboardProvider === 'function' && Platform.OS !== 'web') {
    const Provider = KC.KeyboardProvider;
    return <Provider>{children}</Provider>;
  }
  return <View style={{ flex: 1 }}>{children}</View>;
}

export function KeyboardAvoidingView({ children, style, behavior, keyboardVerticalOffset = 0, ...rest }) {
  if (KC && typeof KC.KeyboardAvoidingView === 'function' && Platform.OS !== 'web') {
    const KCKav = KC.KeyboardAvoidingView;
    return (
      <KCKav
        behavior={behavior || 'padding'}
        keyboardVerticalOffset={keyboardVerticalOffset}
        style={style}
        {...rest}
      >
        {children}
      </KCKav>
    );
  }
  return (
    <RNKeyboardAvoidingView
      behavior={behavior || (Platform.OS === 'ios' ? 'padding' : undefined)}
      keyboardVerticalOffset={keyboardVerticalOffset}
      style={style}
      {...rest}
    >
      {children}
    </RNKeyboardAvoidingView>
  );
}

export function KeyboardAwareScrollView({ children, contentContainerStyle, bottomOffset = 20, ...rest }) {
  if (KC && typeof KC.KeyboardAwareScrollView === 'function' && Platform.OS !== 'web') {
    const KCAware = KC.KeyboardAwareScrollView;
    return (
      <KCAware
        bottomOffset={bottomOffset}
        contentContainerStyle={contentContainerStyle}
        keyboardShouldPersistTaps="handled"
        {...rest}
      >
        {children}
      </KCAware>
    );
  }
  return (
    <ScrollView
      contentContainerStyle={contentContainerStyle}
      keyboardShouldPersistTaps="handled"
      {...rest}
    >
      {children}
    </ScrollView>
  );
}
