import React from 'react';
import { View, Platform } from 'react-native';
import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';
import { useAuth } from '../contexts/AuthContext';

interface AdBannerProps {
  adUnitId?: string;
  size?: BannerAdSize;
}

// Default Test IDs if no unit ID is provided
const DEFAULT_UNIT_ID = Platform.select({
  ios: TestIds.BANNER,
  android: TestIds.BANNER,
}) || TestIds.BANNER;

/**
 * Mobile AdMob Banner Component
 */
export const AdBanner: React.FC<AdBannerProps> = ({ 
  adUnitId = DEFAULT_UNIT_ID,
  size = BannerAdSize.ANCHORED_ADAPTIVE_BANNER 
}) => {
  const { profile }: any = useAuth();
  const isPremium = profile?.global_role === 'admin' || profile?.is_premium;

  if (isPremium) return null;

  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', width: '100%', marginVertical: 10 }}>
      <BannerAd
        unitId={adUnitId}
        size={size}
        requestOptions={{
          requestNonPersonalizedAdsOnly: true,
        }}
        onAdFailedToLoad={(error) => console.error('AdMob error:', error)}
      />
    </div>
  );
};

export default AdBanner;
