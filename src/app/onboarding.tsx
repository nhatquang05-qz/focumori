import { useState } from 'react';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { focumoriAssets } from '@/assets/focumori';
import { Button, Screen, Text } from '@/components/ui';
import { OnboardingSlide } from '@/features/onboarding/onboarding-slide';
import { useTranslation } from '@/locales';
import { completeOnboarding } from '@/services/app-bootstrap';
import { useAppTheme } from '@/theme';

const SLIDES = [
  {
    key: 'intro',
    titleKey: 'onboarding.slide1Title',
    bodyKey: 'onboarding.slide1Body',
    artwork: focumoriAssets.mascot_welcome,
  },
  {
    key: 'focus',
    titleKey: 'onboarding.slide2Title',
    bodyKey: 'onboarding.slide2Body',
    artwork: focumoriAssets.mascot_growing,
  },
  {
    key: 'garden',
    titleKey: 'onboarding.slide3Title',
    bodyKey: 'onboarding.slide3Body',
    artwork: focumoriAssets.garden_decorations_cottage,
  },
] as const;

export default function OnboardingScreen() {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const [stepIndex, setStepIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const isLastSlide = stepIndex === SLIDES.length - 1;
  const activeSlide = SLIDES[stepIndex];

  const handleFinish = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await completeOnboarding();
      router.replace('/(tabs)/focus');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen contentContainerStyle={styles.container}>
      <View style={styles.topBar}>
        <Text variant="label" color="textMuted">
          {t('onboarding.stepIndicator', {
            current: stepIndex + 1,
            total: SLIDES.length,
          })}
        </Text>
        {!isLastSlide ? (
          <Button
            label={t('common.skip')}
            variant="ghost"
            disabled={submitting}
            onPress={() => {
              void handleFinish();
            }}
          />
        ) : (
          <View style={styles.skipPlaceholder} />
        )}
      </View>

      <View style={styles.slideArea}>
        <OnboardingSlide
          title={t(activeSlide.titleKey)}
          body={t(activeSlide.bodyKey)}
          artworkSource={activeSlide.artwork}
          artworkLabel={t(activeSlide.titleKey)}
        />
      </View>

      <View style={[styles.footer, { gap: theme.spacing.md }]}>
        <View
          accessible
          accessibilityLabel={t('onboarding.stepIndicator', {
            current: stepIndex + 1,
            total: SLIDES.length,
          })}
          style={[styles.dots, { gap: theme.spacing.xs }]}
        >
          {SLIDES.map((slide, idx) => (
            <View
              key={slide.key}
              style={[
                styles.dot,
                {
                  width: idx === stepIndex ? 24 : 8,
                  backgroundColor:
                    idx === stepIndex
                      ? theme.colors.primary
                      : theme.colors.borderStrong,
                  borderRadius: theme.radii.full,
                },
              ]}
            />
          ))}
        </View>

        <Button
          label={isLastSlide ? t('onboarding.getStarted') : t('common.next')}
          variant="primary"
          loading={submitting}
          fullWidth
          onPress={() => {
            if (isLastSlide) {
              void handleFinish();
            } else {
              setStepIndex((prev) => Math.min(SLIDES.length - 1, prev + 1));
            }
          }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    justifyContent: 'space-between',
    paddingVertical: 20,
  },
  topBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
  },
  skipPlaceholder: {
    height: 48,
  },
  slideArea: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  footer: {
    width: '100%',
    alignItems: 'center',
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    height: 8,
  },
});
