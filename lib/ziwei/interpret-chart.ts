import { BRANCHES, STEMS } from './constants';
import { vietnameseAstrologyText, vietnameseTerm } from './vietnamese';

type Data = Record<string, unknown>;
const record = (value: unknown): Data => value && typeof value === 'object' && !Array.isArray(value) ? value as Data : {};
const list = (value: unknown): unknown[] => Array.isArray(value) ? value : [];
const label = (value: unknown): string | undefined => typeof value === 'string' ? vietnameseAstrologyText(value) : undefined;
const branch = (value: unknown): string | undefined =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < BRANCHES.length
    ? vietnameseTerm(BRANCHES[value]) : undefined;
const stem = (value: unknown): string | undefined =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < STEMS.length
    ? vietnameseTerm(STEMS[value]) : undefined;

const starTypes: Record<string, string> = { major: 'chính tinh', minor: 'phụ tinh', lucky: 'cát tinh', sha: 'sát tinh' };

function palaceForAi(value: unknown) {
  const p = record(value);
  return {
    cung: label(p.name), diaChi: branch(p.branch), thienCan: stem(p.stem),
    laCungMenh: p.isMingGong, laCungThan: p.isShenGong,
    doiCungDiaChi: branch(p.oppositeBranch),
    voChinhDieu: p.isEmpty, muonSaoTuCung: label(p.borrowedFromName),
    muonSaoTuDiaChi: branch(p.borrowedFromBranch),
    saoMuon: list(p.borrowedStars).map(label),
    sao: list(p.stars).map(value => {
      const s = record(value);
      return {
        ten: label(s.name),
        loai: typeof s.type === 'string' ? starTypes[s.type] : undefined,
        doSang: label(s.brightnessRaw),
        hoa: label(s.siHua),
      };
    }),
    tuHoa: list(p.selfSihua).map(value => {
      const s = record(value);
      return { sao: label(s.starName), hoa: label(s.siHua) };
    }),
  };
}

function periodForAi(value: unknown) {
  const period = record(value);
  const changes = record(period.siHua);
  return {
    tuTuoi: period.startAge, denTuoi: period.endAge,
    cung: label(period.palaceName), diaChi: branch(period.palaceBranch),
    thienCan: label(period.stemName) ?? stem(period.stemIndex),
    tuHoaDaiHan: period.siHua ? {
      hoaLoc: label(changes.lu), hoaQuyen: label(changes.quan),
      hoaKhoa: label(changes.ke), hoaKy: label(changes.ji),
    } : undefined,
  };
}

/** Vietnamese projection for the model; does not change calculation keys or include identifying location/name. */
export function interpretChart(value: unknown) {
  const chart = record(value);
  const birth = record(chart.birthInfo);
  const lunar = record(chart.lunarInfo);
  const periods = list(chart.daXians);
  const current = chart.currentDaXianIndex;
  return {
    ngayLapLaSoDuongLich: { nam: birth.year, thang: birth.month, ngay: birth.day },
    gioChi: branch(birth.hour),
    gioiTinh: birth.gender === 'male' ? 'Nam' : birth.gender === 'female' ? 'Nữ' : undefined,
    amLich: {
      nam: lunar.lunarYear, thang: lunar.lunarMonth, ngay: lunar.lunarDay, thangNhuan: lunar.isLeapMonth,
      tuTruTietKhi: list(lunar.fourPillars).map(label), tuTruAmLich: list(lunar.fourPillarsLunar).map(label),
    },
    menhDiaChi: branch(chart.mingGongBranch), thanDiaChi: branch(chart.shenGongBranch),
    cuc: label(chart.wuxingJuName),
    menhChu: label(chart.mingZhu), thanChu: label(chart.shenZhu), amDuongGioiTinh: label(chart.yinYangGender),
    tuoiHienTai: chart.currentAge,
    daiHanHienTai: typeof current === 'number' && Number.isInteger(current) && current >= 0 && current < periods.length
      ? periodForAi(periods[current]) : undefined,
    daiHan: periods.map(periodForAi),
    cacCung: list(chart.palaces).map(palaceForAi),
  };
}

export function formatInterpretation(text: string): string {
  return vietnameseAstrologyText(text).replace(/\bbranch\s*[:=]?\s*(1[01]|[0-9])\b/gi, (_match, index: string) => `địa chi ${branch(Number(index))}`);
}
