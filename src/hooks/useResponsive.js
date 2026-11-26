import { useWindowDimensions } from 'react-native';

export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const isShortHeight = height < 540;
  const isCompactLandscape = isLandscape && isShortHeight;
  const isDesktop = width >= 1024 && height >= 540;
  const isTablet = width >= 768 && width < 1024 && height >= 540;
  const showSidebar = width >= 768 || (isLandscape && width >= 640);
  const isMobile = !showSidebar;

  return {
    width,
    height,
    isLandscape,
    isShortHeight,
    isCompactLandscape,
    isMobile,
    isTablet,
    isDesktop,
    showSidebar,
  };
}