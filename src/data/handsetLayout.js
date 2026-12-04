export function isHandset({ userAgent = '', mobileHint, touchPoints = 0, shortSide }) {
  if (/iPad|Tablet|PlayBook|Silk/i.test(userAgent)) return false;
  if (/iPhone|iPod|Windows Phone/i.test(userAgent)) return true;

  // iPadOS can identify as a Mac. The physical screen avoids changing modes in Split View.
  if (/Macintosh/i.test(userAgent)) return touchPoints > 1 && shortSide < 600;
  if (/Android/i.test(userAgent)) return mobileHint === true || /Mobile/i.test(userAgent);
  if (mobileHint === true || /Mobi|Opera Mini/i.test(userAgent)) return true;
  if (/Windows NT|CrOS|X11/i.test(userAgent)) return false;
  return touchPoints > 0 && shortSide < 600;
}

export function usesHandsetLayout() {
  const { userAgent, userAgentData, maxTouchPoints } = navigator;
  return isHandset({
    userAgent, mobileHint: userAgentData?.mobile, touchPoints: maxTouchPoints,
    shortSide: Math.min(window.screen.width, window.screen.height),
  });
}
