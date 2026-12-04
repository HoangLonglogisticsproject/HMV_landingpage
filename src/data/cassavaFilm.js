// The HMV Supply Evidence film, episode 01, shown above the cassava supply-evidence photographs (data/cassavaEvidence.js) by
// SupplyEvidenceFilm (features/cassava-supply-evidence) on the cassava procurement page in every language: HMV's own
// documentary on YouTube (the channel @HmvglobalDavid), real footage of natural sun-drying, bulk consolidation, warehouse
// handling and the chips themselves, 47 seconds with the natural on-site sound: no narration, no subtitles, English
// on-screen text only. It is optional: the page never needs it to read the product or to contact HMV, and the scenes make no
// claim about a lot, a volume, a laboratory result, ownership of a facility or a delivery (`qualification`, `scope`).
// Nothing from YouTube loads until the buyer asks for the film: the poster is local (a derivative of the channel's own
// thumbnail, approved in scripts/approved-assets.json) and the player is the privacy-enhanced embed.
import poster from '@/assets/products/cassava-supply-evidence-poster.webp';
import { assetSrc } from '@/lib/utils';

const ID = 'oZl03QiNxLE';

/** The player's address for a film of one language (`filmFor`): the embed, the second to start at and the player's interface language. Asked for, so it autoplays. */
export const filmPlayerSrc = (film, start) => `${film.embedUrl}?${new URLSearchParams({ start, autoplay: 1, rel: 0, playsinline: 1, hl: film.hl })}`;
const t = (en, vi, zh, ko) => ({ en, vi, zh, ko });

export const cassavaFilm = {
  id: ID,
  // The video's own title on YouTube: the player's accessible name, whatever the page's language.
  title: 'Dried Cassava Chips Supply | From Sun-Drying to Bulk Handling | HMV Global',
  watchUrl: `https://www.youtube.com/watch?v=${ID}`,
  embedUrl: `https://www.youtube-nocookie.com/embed/${ID}`,
  poster: { src: assetSrc(poster), width: 1280, height: 720 },
  seconds: 47,
  // Where each scene starts, in seconds (checked against the published video): the player's `start` parameter. The titles are
  // the four scenes of the film in each language.
  chapters: [
    { id: 'sun-drying', start: 0, title: t('Natural sun-drying', 'Phơi nắng tự nhiên', '自然日晒', '햇볕 자연 건조') },
    { id: 'consolidation', start: 14, title: t('Bulk consolidation', 'Tập kết nguồn hàng', '大宗集货', '대량 집하') },
    { id: 'warehouse', start: 18, title: t('Warehouse handling', 'Xử lý hàng trong kho', '仓库作业', '창고 취급') },
    { id: 'product', start: 29, title: t('Product characteristics', 'Đặc điểm sản phẩm', '产品特征', '제품 특성') },
  ],
  // `hl` is the player's own interface language (YouTube's `hl` parameter).
  copy: {
    en: {
      hl: 'en',
      eyebrow: 'HMV SUPPLY EVIDENCE / EPISODE 01',
      title: 'From sun-drying to bulk supply',
      text: "Explore real footage of dried cassava chips and selected handling activities within HMV Global's supply network.",
      meta: 'Actual footage · Natural on-site sound',
      watch: 'Watch the film',
      youtube: 'Watch on YouTube',
      play: 'Play the film',
      chaptersLabel: 'Film chapters',
      qualification: 'Origin, specifications, available volumes and delivery conditions are confirmed for each commercial proposal.',
      scope: 'Footage supplied by HMV. Scenes may show different lots and partner facilities; they do not establish available volume or facility ownership.',
    },
    vi: {
      hl: 'vi',
      eyebrow: 'HMV SUPPLY EVIDENCE / TẬP 01',
      title: 'Từ phơi nắng tự nhiên đến tập kết nguồn hàng',
      text: 'Khám phá hình ảnh thực tế về sắn lát khô và các hoạt động xử lý hàng trong mạng lưới cung ứng của HMV Global.',
      meta: 'Tư liệu thực tế · Âm thanh hiện trường',
      watch: 'Xem video',
      youtube: 'Xem trên YouTube',
      play: 'Phát video',
      chaptersLabel: 'Các phần của video',
      qualification: 'Nguồn gốc, quy cách, sản lượng khả dụng và điều kiện giao hàng được xác nhận theo từng phương án thương mại.',
      scope: 'Tư liệu do HMV cung cấp. Các cảnh có thể thuộc những lô hàng và cơ sở đối tác khác nhau; không xác lập sản lượng khả dụng hay quyền sở hữu cơ sở.',
    },
    zh: {
      hl: 'zh-CN',
      eyebrow: 'HMV SUPPLY EVIDENCE / 第 01 集',
      title: '从自然日晒到大宗集货',
      text: '观看 HMV Global 供应网络中木薯干片及部分仓储作业的实拍影像。',
      meta: '实拍素材 · 现场原声',
      watch: '观看视频',
      youtube: '在 YouTube 观看',
      play: '播放视频',
      chaptersLabel: '视频章节',
      qualification: '原产地、规格、可供数量及交付条件按每个商务方案确认。',
      scope: '影像由 HMV 提供。画面可能来自不同批次和合作场地，不代表可供数量或场地归属。',
      // Where YouTube may not load: the page needs nothing from the film.
      network: '视频通过 YouTube 播放，能否观看取决于您所在的网络环境。无法播放时，产品规格、实景照片和询价渠道均不受影响。',
    },
    ko: {
      hl: 'ko',
      eyebrow: 'HMV SUPPLY EVIDENCE / 1편',
      title: '자연 건조부터 대량 공급까지',
      text: 'HMV Global 공급 네트워크의 타피오카 칩과 일부 취급 현장을 담은 실제 영상을 확인해 보세요.',
      meta: '실제 촬영 영상 · 현장 음향',
      watch: '영상 보기',
      youtube: 'YouTube에서 보기',
      play: '영상 재생',
      chaptersLabel: '영상 챕터',
      qualification: '원산지, 규격, 공급 가능 물량 및 납품 조건은 각 공급 제안별로 확인됩니다.',
      scope: '영상은 HMV가 제공했습니다. 장면은 서로 다른 로트와 협력 시설일 수 있으며, 공급 가능 물량이나 시설 소유를 의미하지 않습니다.',
    },
  },
};

/**
 * The film in one language, flat, for SupplyEvidenceFilm (a client component): its own copy and chapter titles only, so a page
 * carries nothing of the other languages (the Chinese note about the network is on the Chinese page alone). `title` is the card's
 * heading; `playerTitle` the video's own title, the player's accessible name.
 */
export const filmFor = (film, lang) => {
  const { copy, chapters, title, ...shared } = film;
  return { ...shared, playerTitle: title, lang, chapters: chapters.map(chapter => ({ ...chapter, title: chapter.title[lang] })), ...copy[lang] };
};
