// 汇率跟踪元数据
// 数据源：ECB 参考汇率（Frankfurter API）；智利比索/越南盾不在 ECB 覆盖范围，使用新浪离岸市场日 K 线
// 统一直接标价「1 美元 = X 本币」；数据点：日度收盘，时间窗口与股指对齐（近 3 年）

export interface FxMeta {
  /** 唯一标识，统一为 USD + 本币 ISO 码 */
  code: string;
  /** 货币中文名 */
  currency: string;
  /** 展示名（货币名） */
  name: string;
  /** 货币对标签，如 USD/CNY */
  pairLabel: string;
  /** 国家 / 地区 */
  country: string;
  /** Frankfurter / 新浪符号 */
  symbol: string;
  /** 展示小数位 */
  decimals: number;
  /** 备注 */
  note: string;
  /** 采集数据源：frankfurter = ECB 参考汇率；sina = 新浪离岸市场日 K（ECB 未覆盖币种） */
  source: 'frankfurter' | 'sina';
}

export const FX_META: FxMeta[] = [
  {
    code: 'USDCNY',
    currency: '人民币',
    name: '人民币',
    pairLabel: 'USD/CNY',
    country: '中国',
    symbol: 'CNY',
    decimals: 4,
    note: '1 美元兑人民币（ECB 参考汇率）',
    source: 'frankfurter',
  },
  {
    code: 'USDHKD',
    currency: '港币',
    name: '港币',
    pairLabel: 'USD/HKD',
    country: '中国香港',
    symbol: 'HKD',
    decimals: 4,
    note: '1 美元兑港币（联系汇率制度）',
    source: 'frankfurter',
  },
  {
    code: 'USDEUR',
    currency: '欧元',
    name: '欧元',
    pairLabel: 'USD/EUR',
    country: '欧元区',
    symbol: 'EUR',
    decimals: 4,
    note: '1 美元兑欧元',
    source: 'frankfurter',
  },
  {
    code: 'USDGBP',
    currency: '英镑',
    name: '英镑',
    pairLabel: 'USD/GBP',
    country: '英国',
    symbol: 'GBP',
    decimals: 4,
    note: '1 美元兑英镑',
    source: 'frankfurter',
  },
  {
    code: 'USDJPY',
    currency: '日元',
    name: '日元',
    pairLabel: 'USD/JPY',
    country: '日本',
    symbol: 'JPY',
    decimals: 2,
    note: '1 美元兑日元',
    source: 'frankfurter',
  },
  {
    code: 'USDKRW',
    currency: '韩元',
    name: '韩元',
    pairLabel: 'USD/KRW',
    country: '韩国',
    symbol: 'KRW',
    decimals: 0,
    note: '1 美元兑韩元',
    source: 'frankfurter',
  },
  {
    code: 'USDAUD',
    currency: '澳元',
    name: '澳元',
    pairLabel: 'USD/AUD',
    country: '澳大利亚',
    symbol: 'AUD',
    decimals: 4,
    note: '1 美元兑澳元（商品货币，与铁矿石/金价高相关）',
    source: 'frankfurter',
  },
  {
    code: 'USDBRL',
    currency: '巴西里亚尔',
    name: '巴西里亚尔',
    pairLabel: 'USD/BRL',
    country: '巴西',
    symbol: 'BRL',
    decimals: 4,
    note: '1 美元兑巴西里亚尔（大宗商品出口与利差交易敏感货币）',
    source: 'frankfurter',
  },
  {
    code: 'USDMXN',
    currency: '墨西哥比索',
    name: '墨西哥比索',
    pairLabel: 'USD/MXN',
    country: '墨西哥',
    symbol: 'MXN',
    decimals: 4,
    note: '1 美元兑墨西哥比索（近岸制造与美国利率高敏感）',
    source: 'frankfurter',
  },
  {
    code: 'USDSGD',
    currency: '新加坡元',
    name: '新加坡元',
    pairLabel: 'USD/SGD',
    country: '新加坡',
    symbol: 'SGD',
    decimals: 4,
    note: '1 美元兑新加坡元（管理浮动汇率，金融中心货币）',
    source: 'frankfurter',
  },
  {
    code: 'USDMYR',
    currency: '马来西亚林吉特',
    name: '马来西亚林吉特',
    pairLabel: 'USD/MYR',
    country: '马来西亚',
    symbol: 'MYR',
    decimals: 4,
    note: '1 美元兑马来西亚林吉特（原油棕榈油出口国货币）',
    source: 'frankfurter',
  },
  {
    code: 'USDIDR',
    currency: '印尼盾',
    name: '印尼盾',
    pairLabel: 'USD/IDR',
    country: '印度尼西亚',
    symbol: 'IDR',
    decimals: 0,
    note: '1 美元兑印尼盾（煤炭镍出口与美元回流敏感）',
    source: 'frankfurter',
  },
  {
    code: 'USDCLP',
    currency: '智利比索',
    name: '智利比索',
    pairLabel: 'USD/CLP',
    country: '智利',
    symbol: 'clp',
    decimals: 0,
    note: '1 美元兑智利比索（铜价高相关；离岸市场报价，滞后 1-2 个交易日）',
    source: 'sina',
  },
  {
    code: 'USDVND',
    currency: '越南盾',
    name: '越南盾',
    pairLabel: 'USD/VND',
    country: '越南',
    symbol: 'vnd',
    decimals: 0,
    note: '1 美元兑越南盾（汇率走廊管理；离岸市场报价，滞后 1-2 个交易日）',
    source: 'sina',
  },
];
