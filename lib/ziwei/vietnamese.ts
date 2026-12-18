/** Display translations; calculation keys remain in their original form. */
const TERMS: Record<string, string> = {
  '甲': 'Giáp', '乙': 'Ất', '丙': 'Bính', '丁': 'Đinh', '戊': 'Mậu',
  '己': 'Kỷ', '庚': 'Canh', '辛': 'Tân', '壬': 'Nhâm', '癸': 'Quý',
  '子': 'Tý', '丑': 'Sửu', '寅': 'Dần', '卯': 'Mão', '辰': 'Thìn', '巳': 'Tỵ',
  '午': 'Ngọ', '未': 'Mùi', '申': 'Thân', '酉': 'Dậu', '戌': 'Tuất', '亥': 'Hợi',
  '命宫': 'Mệnh', '兄弟宫': 'Huynh Đệ', '夫妻宫': 'Phu Thê', '子女宫': 'Tử Tức',
  '财帛宫': 'Tài Bạch', '疾厄宫': 'Tật Ách', '迁移宫': 'Thiên Di', '交友宫': 'Nô Bộc',
  '官禄宫': 'Quan Lộc', '田宅宫': 'Điền Trạch', '福德宫': 'Phúc Đức', '父母宫': 'Phụ Mẫu',
  '兄弟': 'Huynh Đệ', '夫妻': 'Phu Thê', '子女': 'Tử Tức', '财帛': 'Tài Bạch',
  '疾厄': 'Tật Ách', '迁移': 'Thiên Di', '仆役': 'Nô Bộc', '交友': 'Nô Bộc',
  '官禄': 'Quan Lộc', '田宅': 'Điền Trạch', '福德': 'Phúc Đức', '父母': 'Phụ Mẫu',
  '紫微': 'Tử Vi', '天机': 'Thiên Cơ', '太阳': 'Thái Dương', '武曲': 'Vũ Khúc',
  '天同': 'Thiên Đồng', '廉贞': 'Liêm Trinh', '天府': 'Thiên Phủ', '太阴': 'Thái Âm',
  '贪狼': 'Tham Lang', '巨门': 'Cự Môn', '天相': 'Thiên Tướng', '天梁': 'Thiên Lương',
  '七杀': 'Thất Sát', '破军': 'Phá Quân', '左辅': 'Tả Phù', '右弼': 'Hữu Bật',
  '文昌': 'Văn Xương', '文曲': 'Văn Khúc', '天魁': 'Thiên Khôi', '天钺': 'Thiên Việt',
  '禄存': 'Lộc Tồn', '天马': 'Thiên Mã', '擎羊': 'Kình Dương', '陀罗': 'Đà La',
  '火星': 'Hỏa Tinh', '铃星': 'Linh Tinh', '地空': 'Địa Không', '地劫': 'Địa Kiếp',
  '三台': 'Tam Thai', '八座': 'Bát Tọa', '凤阁': 'Phượng Các', '副截': 'Phụ Triệt',
  '副旬': 'Phụ Tuần', '台辅': 'Thai Phụ', '天伤': 'Thiên Thương', '天使': 'Thiên Sứ',
  '天刑': 'Thiên Hình', '天厨': 'Thiên Trù', '天哭': 'Thiên Khốc', '天喜': 'Thiên Hỷ',
  '天姚': 'Thiên Diêu', '天官': 'Thiên Quan', '天寿': 'Thiên Thọ', '天巫': 'Thiên Vu',
  '天才': 'Thiên Tài', '天月': 'Thiên Nguyệt', '天福': 'Thiên Phúc', '天空': 'Thiên Không',
  '天虚': 'Thiên Hư', '天贵': 'Thiên Quý', '孤辰': 'Cô Thần', '寡宿': 'Quả Tú',
  '封诰': 'Phong Cáo', '年解': 'Niên Giải', '恩光': 'Ân Quang', '截空': 'Triệt Không',
  '旬空': 'Tuần Không', '月德': 'Nguyệt Đức', '破碎': 'Phá Toái', '红鸾': 'Hồng Loan',
  '蜚廉': 'Phi Liêm', '解神': 'Giải Thần', '阴煞': 'Âm Sát', '龙池': 'Long Trì',
  '禄': 'Lộc', '权': 'Quyền', '科': 'Khoa', '忌': 'Kỵ',
  '庙': 'Miếu', '旺': 'Vượng', '得': 'Đắc', '利': 'Lợi', '平': 'Bình',
  '不': 'Bất', '闲': 'Nhàn', '陷': 'Hãm', '地': 'Địa',
  '水二局': 'Thủy nhị cục', '木三局': 'Mộc tam cục', '金四局': 'Kim tứ cục',
  '土五局': 'Thổ ngũ cục', '火六局': 'Hỏa lục cục',
  '将星': 'Tướng Tinh', '攀鞍': 'Phàn Yên', '岁驿': 'Tuế Dịch', '息神': 'Tức Thần',
  '华盖': 'Hoa Cái', '劫煞': 'Kiếp Sát', '灾煞': 'Tai Sát', '天煞': 'Thiên Sát',
  '指背': 'Chỉ Bối', '咸池': 'Hàm Trì', '月煞': 'Nguyệt Sát', '亡神': 'Vong Thần',
  '岁建': 'Thái Tuế', '晦气': 'Hối Khí', '丧门': 'Tang Môn', '贯索': 'Quán Sách',
  '官符': 'Quan Phù', '小耗': 'Tiểu Hao', '岁破': 'Tuế Phá', '龙德': 'Long Đức',
  '白虎': 'Bạch Hổ', '天德': 'Thiên Đức', '吊客': 'Điếu Khách', '病符': 'Bệnh Phù',
  '博士': 'Bác Sĩ', '力士': 'Lực Sĩ', '青龙': 'Thanh Long', '将军': 'Tướng Quân',
  '奏书': 'Tấu Thư', '飞廉': 'Phi Liêm', '喜神': 'Hỷ Thần', '大耗': 'Đại Hao',
  '伏兵': 'Phục Binh',
  '阳男': 'Dương nam', '阴男': 'Âm nam', '阳女': 'Dương nữ', '阴女': 'Âm nữ',
  '化': 'Hóa', '空宫': 'Vô chính diệu',
};

export function vietnameseTerm(value: string): string {
  return Object.prototype.hasOwnProperty.call(TERMS, value) ? TERMS[value] : value;
}

const TERM_KEYS = Object.keys(TERMS).sort((a, b) => b.length - a.length);

/** Translate only complete sequences of known terms, never guessing unknown text. */
export function vietnameseAstrologyText(value: string): string {
  return value.replace(/[\u3400-\u9fff]+/gu, sequence => {
    const translated: string[] = [];
    let remaining = sequence;
    while (remaining) {
      const match = TERM_KEYS.find(term => remaining.startsWith(term));
      if (!match) return sequence;
      translated.push(TERMS[match]);
      remaining = remaining.slice(match.length);
    }
    return translated.join(' ');
  });
}

export function vietnameseStemBranch(stem: string, branch: string): string {
  return `${vietnameseTerm(stem)} ${vietnameseTerm(branch)}`;
}
