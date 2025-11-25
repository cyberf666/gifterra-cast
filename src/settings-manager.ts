/**
 * Gifterra Cast - 設定管理
 *
 * NOTE: プロトタイプのためメモリ上の Map で管理
 * 本番環境では PostgreSQL, MongoDB などの DB に置き換え予定
 */

import { OverlaySettings, DEFAULT_SETTINGS } from './types';

export class SettingsManager {
  // NOTE: 本番では DB に置き換え
  private settings: Map<string, OverlaySettings> = new Map();

  /**
   * 配信者の設定を取得（存在しない場合はデフォルト設定を返す）
   */
  public getSettings(streamerId: string): OverlaySettings {
    const existing = this.settings.get(streamerId);

    if (existing) {
      return existing;
    }

    // デフォルト設定を返す
    const defaultSettings: OverlaySettings = {
      streamerId,
      ...DEFAULT_SETTINGS
    };

    return defaultSettings;
  }

  /**
   * 配信者の設定を保存
   */
  public saveSettings(streamerId: string, settings: Partial<OverlaySettings>): OverlaySettings {
    const current = this.getSettings(streamerId);

    const updated: OverlaySettings = {
      ...current,
      ...settings,
      streamerId // streamerId は変更不可
    };

    // バリデーション
    this.validateSettings(updated);

    // NOTE: 本番では DB への保存処理
    this.settings.set(streamerId, updated);

    console.log(`✅ Settings saved for streamerId: ${streamerId}`);
    return updated;
  }

  /**
   * 設定のバリデーション
   */
  private validateSettings(settings: OverlaySettings): void {
    // Theme チェック
    const validThemes = ['light', 'dark', 'neon'];
    if (!validThemes.includes(settings.theme)) {
      throw new Error(`Invalid theme: ${settings.theme}`);
    }

    // Position チェック
    const validPositions = ['top-left', 'top-right', 'bottom-left', 'bottom-right', 'center'];
    if (!validPositions.includes(settings.position)) {
      throw new Error(`Invalid position: ${settings.position}`);
    }

    // Animation チェック
    const validAnimations = ['slide', 'bounce', 'fade'];
    if (!validAnimations.includes(settings.animationStyle)) {
      throw new Error(`Invalid animationStyle: ${settings.animationStyle}`);
    }

    // Primary color チェック（簡易的な16進数チェック）
    if (!/^#[0-9A-Fa-f]{6}$/.test(settings.primaryColor)) {
      throw new Error(`Invalid primaryColor format: ${settings.primaryColor}`);
    }

    // minAmountToShow チェック
    if (typeof settings.minAmountToShow !== 'number' || settings.minAmountToShow < 0) {
      throw new Error(`Invalid minAmountToShow: ${settings.minAmountToShow}`);
    }

    // soundUrl チェック（存在する場合のみ）
    if (settings.soundUrl && settings.soundUrl.length > 0) {
      try {
        new URL(settings.soundUrl);
      } catch {
        throw new Error(`Invalid soundUrl format: ${settings.soundUrl}`);
      }
    }
  }

  /**
   * すべての設定を取得（デバッグ用）
   */
  public getAllSettings(): OverlaySettings[] {
    return Array.from(this.settings.values());
  }

  /**
   * 設定を削除（デバッグ用）
   */
  public deleteSettings(streamerId: string): boolean {
    return this.settings.delete(streamerId);
  }
}
