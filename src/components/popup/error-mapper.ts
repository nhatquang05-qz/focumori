import type { SupportedLocale } from '../../locales';

/**
 * Maps internal domain/database errors into calm, user-friendly localized messages.
 * Never exposes raw SQLite errors, stack traces, or internal exception names.
 */
export function mapErrorToFriendlyMessage(
  error: unknown,
  locale: SupportedLocale = 'en',
): string {
  const isVi = locale === 'vi';
  const name = error instanceof Error ? error.name : '';
  const raw = error instanceof Error ? error.message : String(error ?? '');
  const lower = raw.toLowerCase();

  if (name === 'InsufficientBalanceError' || lower.includes('insufficient')) {
    return isVi
      ? 'Số dư Lá hoặc Sương chưa đủ cho thao tác này.'
      : 'You do not have enough Leaf or Dew for this.';
  }

  if (name === 'DuplicateRewardError' || lower.includes('already processed')) {
    return isVi
      ? 'Phần thưởng này đã được nhận trước đó.'
      : 'This reward has already been claimed.';
  }

  if (name === 'GardenTileOccupiedError' || lower.includes('already occupied')) {
    return isVi
      ? 'Vị trí này đã có vật phẩm khác. Hãy chọn ô trống nhé.'
      : 'That spot is already occupied. Please choose an open tile.';
  }

  if (
    name === 'InvalidGardenCoordinateError' ||
    lower.includes('invalid garden coordinate')
  ) {
    return isVi
      ? 'Vật phẩm vượt ra ngoài ranh giới khu vườn.'
      : 'That item does not fit inside the garden boundary.';
  }

  if (name === 'PlantAlreadyPlacedError' || lower.includes('already placed')) {
    return isVi
      ? 'Cây này đã được đặt trong khu vườn rồi.'
      : 'This plant is already placed in your garden.';
  }

  if (
    name === 'UnsupportedRotationError' ||
    lower.includes('does not support isometric rotation')
  ) {
    return isVi
      ? 'Vật phẩm này giữ nguyên góc nhìn cố định để không bị méo hình.'
      : 'This item keeps a fixed perspective and cannot be rotated.';
  }

  if (name === 'ActiveSessionExistsError') {
    return isVi
      ? 'Bạn đang có một phiên tập trung đang diễn ra.'
      : 'A focus session is already in progress.';
  }

  if (name === 'InvalidFocusDurationError') {
    return isVi
      ? 'Hãy chọn thời lượng từ 5 đến 180 phút.'
      : 'Please choose a duration between 5 and 180 minutes.';
  }

  if (name === 'BackupValidationError') {
    return isVi
      ? 'Tệp sao lưu không hợp lệ hoặc bị hỏng. Dữ liệu hiện tại vẫn an toàn.'
      : 'This backup file is invalid or corrupted. Your current data is safe.';
  }

  if (name === 'ShopValidationError' || name === 'GardenExpansionError') {
    if (lower.includes('level')) {
      return isVi
        ? 'Bạn cần đạt cấp độ cao hơn để mở khóa mục này.'
        : 'Reach a higher gardener level to unlock this item.';
    }
    if (lower.includes('already unlocked')) {
      return isVi
        ? 'Loài cây này đã được mở khóa rồi.'
        : 'This plant species is already unlocked.';
    }
    if (lower.includes('maximum size')) {
      return isVi
        ? 'Khu vườn của bạn đã đạt kích thước tối đa.'
        : 'Your garden is already at maximum size.';
    }
  }

  // Never leak SQLite/internal stack messages to end users
  if (
    lower.includes('sqlite') ||
    lower.includes('constraint') ||
    lower.includes('syntax error') ||
    lower.includes('no such table') ||
    lower.includes('database is locked')
  ) {
    return isVi
      ? 'Không thể lưu thay đổi lúc này. Vui lòng thử lại.'
      : 'Unable to save changes right now. Please try again.';
  }

  return isVi
    ? 'Đã xảy ra sự cố nhỏ. Vui lòng thử lại.'
    : 'Something went wrong. Please try again.';
}
