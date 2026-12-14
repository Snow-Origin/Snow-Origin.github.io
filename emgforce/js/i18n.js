// Chinese-first strings with an English toggle. Elements carry data-i18n="key".
const STRINGS = {
  zh: {
    'doc.title': '雪梦未来 EmgForce-4D：肌电触觉感知基座模型',
    'nav.overview': '性能预览', 'nav.demo': '演示',
    'lang.switch': 'EN',
    'hero.subtitle': '肌电触觉感知基座模型',
    'hero.affil': '雪梦未来 Snow Origin',
    'btn.demo': '观看演示', 'btn.site': '官网', 'btn.contact': '联系我们',
    'hero.caption': '神经腕带 · 裸手推理 · 一个模型同时输出 4D / 3D / 1D 力感知',
    'abstract.title': '摘要',
    'abstract.body': 'EmgForce-4D 是雪梦未来的肌电触觉感知基座模型：手上不戴任何传感器，只凭神经腕带，就能感知手的接触与受力。一个模型同时输出四个层级：V4 在 474 个传感器原始测点上的 4D 力感知、V3 统一到 MANO 手表面的 4D 力感知、V2 五指 3D 力，以及 V1 五指接触与 1D 力大小。接触检测与触觉指标如下。',
    'overview.title': '性能预览',
    'overview.note': '每根轴的刻度为该指标的真实数值；误差轴反向，越靠外误差越小（角度 100° → 0°、力 2 N → 0）。力误差为全部有效帧：V4（法向分量）与 V3（三维）按单个测点，V2/V1 按单根手指。',
    'level.v4.name': '4D 力感知', 'level.v4.sub': '474 个传感器原始测点',
    'level.v4.spec': '474 × 3|模组局部坐标|切向 x / y ＋ 法向 z',
    'level.v4.line': '测点接触检测 · 每点 3D 力方向与大小',
    'level.v3.name': '统一 4D 力感知', 'level.v3.sub': 'MANO 手表面测力点',
    'level.v3.spec': '474 × 3|MANO 手部坐标',
    'level.v3.line': '受力位置、范围与方向一目了然',
    'level.v2.name': '五指 3D 力', 'level.v2.sub': '每指一个 3D 力向量',
    'level.v2.spec': '5 × 3|SDK 指轴',
    'level.v2.line': '单指 3D 力方向与大小 · 接触检测',
    'level.v1.name': '五指接触与 1D 力大小', 'level.v1.sub': '每指接触与力大小',
    'level.v1.spec': '5 × (接触, 力大小)',
    'level.v1.line': '五指接触检测 · 1D 力大小',
    'axis.f1': '接触 F1', 'axis.ap': '接触 AP', 'axis.force': '力误差', 'axis.lt30': '方向误差\n<30° 占比',
    'axis.dir': '方向\n中位误差', 'axis.azimuth': '切向方位\n中位误差', 'axis.tilt': '法向倾角\n中位误差',
    'tile.v3_f1': '测点接触 F1', 'tile.v4_tilt': '法向倾角中位误差', 'tile.v4_azimuth': '切向方位中位误差', 'tile.v4_normal_all': '法向分力误差（全部有效帧）',
    'tile.v3_dir': '方向中位误差', 'tile.v3_lt30': '方向误差 <30° 占比', 'tile.v3_all': '测点力误差（全部有效帧）',
    'tile.v2_dir': '方向中位误差（常数基准 {b}°）', 'tile.v2_lt30': '方向误差 <30° 占比', 'tile.v2_all': '3D 力误差（全部有效帧）',
    'tile.finger_f1': '接触检测 F1', 'tile.finger_ap': '接触检测 AP', 'tile.v1_all': '力大小误差（全部有效帧）',
    'demo.title': '演示',
    'demo.subject': '录制段',
    'footer.site': '官网：', 'footer.wechat': '微信公众号', 'footer.copy': '© 2026 雪梦未来 Snow Origin',
  },
  en: {
    'doc.title': 'Snow Origin EmgForce-4D: A Foundation Model for EMG Tactile Sensing',
    'nav.overview': 'Performance', 'nav.demo': 'Demo',
    'lang.switch': '中文',
    'hero.subtitle': 'A Foundation Model for EMG Tactile Sensing',
    'hero.affil': 'Snow Origin',
    'btn.demo': 'Watch demo', 'btn.site': 'Website', 'btn.contact': 'Contact',
    'hero.caption': 'Neural wristband · bare-hand inference · one model outputs 4D / 3D / 1D force sensing',
    'abstract.title': 'Abstract',
    'abstract.body': 'EmgForce-4D is Snow Origin’s foundation model for EMG tactile sensing: it senses contact and force on a hand that wears no sensors, using only a neural wristband. One model outputs four levels at once: V4, 4D force sensing at 474 raw sensor taxels; V3, unified 4D force sensing on the MANO hand surface; V2, 3D force per finger; and V1, per-finger contact and 1D force magnitude. Contact-detection and tactile metrics are shown below.',
    'overview.title': 'Performance Overview',
    'overview.note': 'Each axis is ticked in its metric’s raw units; error axes are flipped so outer means smaller error (angles 100° → 0°, force 2 N → 0). Force errors are over all valid frames: per taxel for V4 (normal component) and V3 (3D), per finger for V2/V1.',
    'level.v4.name': '4D force sensing', 'level.v4.sub': '474 raw sensor taxels',
    'level.v4.spec': '474 × 3|module-local frame|shear x / y + normal z',
    'level.v4.line': 'Taxel contact detection · 3D force direction and size per taxel',
    'level.v3.name': 'Unified 4D force sensing', 'level.v3.sub': 'MANO hand-surface taxels',
    'level.v3.spec': '474 × 3|MANO hand frame',
    'level.v3.line': 'Where force acts, how widely, and in which direction',
    'level.v2.name': '3D finger force', 'level.v2.sub': 'One 3D force vector per finger',
    'level.v2.spec': '5 × 3|SDK finger axes',
    'level.v2.line': '3D force direction and size per finger · contact detection',
    'level.v1.name': 'Finger contact & 1D force', 'level.v1.sub': 'Contact and force magnitude per finger',
    'level.v1.spec': '5 × (contact, magnitude)',
    'level.v1.line': 'Finger contact detection · 1D force magnitude',
    'axis.f1': 'Contact F1', 'axis.ap': 'Contact AP', 'axis.force': 'Force error', 'axis.lt30': 'Direction\nerror <30°',
    'axis.dir': 'Median\ndirection error', 'axis.azimuth': 'Median shear-\nazimuth error', 'axis.tilt': 'Median normal-\ntilt error',
    'tile.v3_f1': 'Taxel contact F1', 'tile.v4_tilt': 'Median normal-tilt error', 'tile.v4_azimuth': 'Median shear-azimuth error', 'tile.v4_normal_all': 'Normal-force error (all valid frames)',
    'tile.v3_dir': 'Median direction error', 'tile.v3_lt30': 'Direction error <30°', 'tile.v3_all': 'Taxel force error (all valid frames)',
    'tile.v2_dir': 'Median direction error (constant {b}°)', 'tile.v2_lt30': 'Direction error <30°', 'tile.v2_all': '3D force error (all valid frames)',
    'tile.finger_f1': 'Contact F1', 'tile.finger_ap': 'Contact AP', 'tile.v1_all': 'Magnitude error (all valid frames)',
    'demo.title': 'Demo',
    'demo.subject': 'Session',
    'footer.site': 'Website: ', 'footer.wechat': 'WeChat', 'footer.copy': '© 2026 Snow Origin',
  },
};

let lang = 'zh';
try { lang = localStorage.getItem('emgforce-lang') || 'zh'; } catch { /* storage blocked */ }

export function t(key, vars = {}) {
  const s = STRINGS[lang][key] ?? STRINGS.zh[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}
export function currentLang() { return lang; }

export function apply() {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = t('doc.title');
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
}

export function toggle() {
  lang = lang === 'zh' ? 'en' : 'zh';
  try { localStorage.setItem('emgforce-lang', lang); } catch { /* storage blocked */ }
  apply();
}
