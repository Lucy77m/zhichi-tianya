// 角色专属名牌色调映射，供正文对话框与书卷风「回想」页共用。
export function speakerTone(name) {
  if (!name) return 'narrator';
  if (name.includes('许照')) return 'xuzhao';
  if (name.includes('何安')) return 'hean';
  if (name.includes('孟铎')) return 'mengduo';
  if (name.includes('师尊')) return 'master';
  if (name.includes('周莹')) return 'zhouying';
  if (name.includes('林素')) return 'linsu';
  if (name.includes('沈禾')) return 'shenhe';
  if (name.includes('外门弟子')) return 'disciple';
  return 'other';
}
