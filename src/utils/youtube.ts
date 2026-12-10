/**
 * Extracts an 11-character YouTube video ID from common YouTube URL formats
 * or returns the trimmed ID if the input already looks like one.
 */
export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) {
    return null;
  }

  const directIdPattern = /^[a-zA-Z0-9_-]{11}$/;
  if (directIdPattern.test(trimmed)) {
    return trimmed;
  }

  try {
    const withProtocol = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const url = new URL(withProtocol);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const candidate = url.pathname.split('/').filter(Boolean)[0] ?? '';
      return directIdPattern.test(candidate) ? candidate : null;
    }

    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      const vParam = url.searchParams.get('v');
      if (vParam && directIdPattern.test(vParam)) {
        return vParam;
      }

      const segments = url.pathname.split('/').filter(Boolean);
      if (
        segments.length >= 2 &&
        (segments[0] === 'embed' || segments[0] === 'shorts' || segments[0] === 'live')
      ) {
        return directIdPattern.test(segments[1]) ? segments[1] : null;
      }
    }
  } catch {
    return null;
  }

  return null;
}

export interface YouTubeErrorInfo {
  title: string;
  descriptionEn: string;
  descriptionFa: string;
  isEmbeddingDisabled: boolean;
}

/**
 * Maps official YouTube IFrame Player API error codes to learner-friendly messages.
 */
export function describeYouTubeError(errorCode: number): YouTubeErrorInfo {
  switch (errorCode) {
    case 101:
    case 150:
      return {
        title: 'Embedding Disabled by Video Owner',
        descriptionEn:
          'YouTube blocked playback here (Error 150/101) because the copyright holder or channel disabled embedding outside YouTube.com.',
        descriptionFa:
          'صاحب اثر یا یوتیوب اجازه پخش این ویدیو را در سایت‌های دیگر غیرفعال کرده است (خطای ۱۵۰/۱۰۱).',
        isEmbeddingDisabled: true,
      };
    case 100:
      return {
        title: 'Video Not Found or Private',
        descriptionEn:
          'This YouTube video was removed, marked private, or is unavailable.',
        descriptionFa:
          'این ویدیو پیدا نشد، خصوصی است یا از یوتیوب حذف شده است.',
        isEmbeddingDisabled: false,
      };
    case 2:
      return {
        title: 'Invalid YouTube Video ID',
        descriptionEn:
          'The provided YouTube link or video ID is invalid.',
        descriptionFa: 'لینک یا شناسه ویدیوی یوتیوب معتبر نیست.',
        isEmbeddingDisabled: false,
      };
    case 5:
      return {
        title: 'Player Playback Error',
        descriptionEn:
          'The HTML5 YouTube player encountered an issue playing this video in your browser.',
        descriptionFa:
          'پخش‌کننده ویدیو در مرورگر شما با خطا مواجه شد.',
        isEmbeddingDisabled: false,
      };
    default:
      return {
        title: 'Unable to Play Video',
        descriptionEn: `YouTube reported error code ${errorCode}. Check your internet/VPN connection or try another video.`,
        descriptionFa: `یوتیوب کد خطای ${errorCode} را برگرداند. اتصال اینترنت یا VPN خود را بررسی کنید.`,
        isEmbeddingDisabled: false,
      };
  }
}
