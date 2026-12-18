import type { Category, Transaction } from '@/types/finance';

export interface ImportedTransactionCandidate {
  id: string;
  dateISO: string;
  description: string;
  amountCents: number;
  type: 'income' | 'expense';
  categoryId: string;
  isDuplicate: boolean;
  selected: boolean;
  rawLine?: string;
}

export interface StatementParseResult {
  format: 'csv' | 'ofx';
  items: ImportedTransactionCandidate[];
  duplicatesCount: number;
  warnings: string[];
}

interface RawParsedEntry {
  dateISO: string;
  description: string;
  signedAmountCents: number;
  explicitType?: 'income' | 'expense';
  rawLine?: string;
}

const CARD_PAYMENT_PATTERNS = [
  'pagamento recebido',
  'pagamento de fatura',
  'pagamento fatura',
  'pgto fatura',
  'pagto fatura',
  'pag fatura',
  'pagamento efetuado',
  'fatura paga',
];

const IGNORED_SUMMARY_PATTERNS = [
  /^saldo\s+anterior\b/,
  /^saldo\s+do\s+dia\b/,
  /^saldo\s+final\b/,
  /^saldo\s+atual\b/,
  /^saldo\s+disponivel\b/,
  /^saldo\s+bloqueado\b/,
  /^total\s+da\s+fatura\b/,
];

const CATEGORY_KEYWORD_RULES: Array<{
  slug: string;
  type: 'income' | 'expense';
  keywords: string[];
}> = [
  {
    slug: 'salario',
    type: 'income',
    keywords: [
      'salario',
      'holerite',
      'folha de pagamento',
      'pagamento mensal',
      'adiantamento salarial',
      'pro labore',
      'pro-labore',
      'decimo terceiro',
      '13o salario',
      'ferias',
    ],
  },
  {
    slug: 'freelance',
    type: 'income',
    keywords: [
      'freela',
      'freelance',
      'projeto',
      'consultoria',
      'honorarios',
      'servicos prestados',
      'cliente',
      'pix recebido',
      'transferencia recebida',
    ],
  },
  {
    slug: 'rendimentos',
    type: 'income',
    keywords: [
      'rendimento',
      'cdb',
      'tesouro',
      'dividendo',
      'jcp',
      'caixinha',
      'juros',
      'resgate',
      'cashback',
      'poupanca',
      'lci',
      'lca',
      'fundo',
    ],
  },
  {
    slug: 'alimentacao',
    type: 'expense',
    keywords: [
      'mercado',
      'supermercado',
      'hipermercado',
      'atacadao',
      'assai',
      'carrefour',
      'pao de acucar',
      'hortifruti',
      'sacolao',
      'ifood',
      'rappi',
      'aiqfome',
      'ubereats',
      'padaria',
      'panificadora',
      'restaurante',
      'lanchonete',
      'lanche',
      'pizza',
      'pizzaria',
      'hamburguer',
      'burger',
      'mcdonald',
      'starbucks',
      'cafe',
      'cafeteria',
      'acougue',
      'feira',
      'almoco',
      'jantar',
      'comida',
      'churrascaria',
      'sushi',
      'doceria',
      'sorveteria',
      'bistro',
    ],
  },
  {
    slug: 'transporte',
    type: 'expense',
    keywords: [
      'uber',
      '99app',
      '99pop',
      '99taxi',
      '99 ',
      'cabify',
      'indrive',
      'taxi',
      'posto',
      'gasolina',
      'combustivel',
      'etanol',
      'shell',
      'ipiranga',
      'petrobras',
      'estacionamento',
      'estapar',
      'pedagio',
      'sem parar',
      'veloe',
      'conectcar',
      'bilhete unico',
      'metro',
      'onibus',
      'passagem',
      'latam',
      'azul linhas',
      'gol linhas',
      'oficina',
      'mecanica',
      'borracharia',
    ],
  },
  {
    slug: 'saude',
    type: 'expense',
    keywords: [
      'farmacia',
      'drogaria',
      'drogasil',
      'droga raia',
      'drogaraia',
      'pacheco',
      'panvel',
      'pague menos',
      'ultrafarma',
      'remedio',
      'medico',
      'clinica',
      'hospital',
      'laboratorio',
      'fleury',
      'delboni',
      'exame',
      'consulta',
      'dentista',
      'odonto',
      'psicolog',
      'terapia',
      'academia',
      'smart fit',
      'smartfit',
      'bluefit',
      'gympass',
      'wellhub',
      'totalpass',
      'plano de saude',
      'unimed',
      'amil',
      'sulamerica',
    ],
  },
  {
    slug: 'assinaturas',
    type: 'expense',
    keywords: [
      'netflix',
      'spotify',
      'amazon prime',
      'prime video',
      'disney',
      'hbo',
      'globoplay',
      'youtube',
      'apple.com',
      'icloud',
      'google one',
      'google storage',
      'microsoft',
      'adobe',
      'chatgpt',
      'openai',
      'claude',
      'anthropic',
      'notion',
      'figma',
      'canva',
      'github',
      'vercel',
      'deezer',
      'tidal',
      'crunchyroll',
      'paramount',
      'meli+',
      'meli mais',
      'assinatura',
      'mensalidade',
    ],
  },
  {
    slug: 'moradia',
    type: 'expense',
    keywords: [
      'aluguel',
      'condominio',
      'luz',
      'energia',
      'enel',
      'cemig',
      'copel',
      'cpfl',
      'light',
      'celesc',
      'equatorial',
      'agua',
      'sabesp',
      'sanepar',
      'copasa',
      'cedae',
      'internet',
      'vivo',
      'claro',
      'tim',
      'fibra',
      'gas',
      'comgas',
      'ultragaz',
      'iptu',
      'seguro residencial',
      'leroy merlin',
      'telhanorte',
    ],
  },
  {
    slug: 'lazer',
    type: 'expense',
    keywords: [
      'cinema',
      'cinemark',
      'kinoplex',
      'ingresso',
      'sympla',
      'eventim',
      'teatro',
      'show',
      'viagem',
      'hotel',
      'airbnb',
      'booking',
      'decolar',
      'parque',
      'steam',
      'playstation',
      'psn',
      'xbox',
      'nintendo',
      'livraria',
      'shopee',
      'mercado livre',
      'mercadolivre',
      'magalu',
      'shein',
      'shopping',
    ],
  },
];

function stripBom(content: string): string {
  return content.charCodeAt(0) === 0xfeff ? content.slice(1) : content;
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeForDuplicate(value: string): string {
  return normalizeText(value).replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
}

function decodeXmlEntities(value: string): string {
  return value
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'");
}

function isValidDateParts(year: number, month: number, day: number): boolean {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return false;
  }
  if (year < 1990 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function formatDateISO(year: number, month: number, day: number): string | null {
  if (!isValidDateParts(year, month, day)) return null;
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function parseFlexibleDate(raw: string): string | null {
  const cleaned = raw.trim().replace(/^["']|["']$/g, '');
  if (!cleaned) return null;

  // YYYY-MM-DD or YYYY/MM/DD (optionally followed by time)
  const isoMatch = cleaned.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/);
  if (isoMatch) {
    return formatDateISO(
      Number.parseInt(isoMatch[1], 10),
      Number.parseInt(isoMatch[2], 10),
      Number.parseInt(isoMatch[3], 10)
    );
  }

  // DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY or DD/MM/YY
  const brMatch = cleaned.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})(?:\s.*)?$/);
  if (brMatch) {
    const day = Number.parseInt(brMatch[1], 10);
    const month = Number.parseInt(brMatch[2], 10);
    const rawYear = Number.parseInt(brMatch[3], 10);
    const year = rawYear < 100 ? 2000 + rawYear : rawYear;
    return formatDateISO(year, month, day);
  }

  // OFX / compact YYYYMMDD...
  const compactMatch = cleaned.match(/^(\d{4})(\d{2})(\d{2})/);
  if (compactMatch) {
    return formatDateISO(
      Number.parseInt(compactMatch[1], 10),
      Number.parseInt(compactMatch[2], 10),
      Number.parseInt(compactMatch[3], 10)
    );
  }

  return null;
}

function parseSignedAmountToCents(raw: string): number | null {
  const trimmed = raw.trim().replace(/^["']|["']$/g, '');
  if (!trimmed) return null;

  let working = trimmed
    .replace(/\u00a0/g, ' ')
    .replace(/\b(?:R\$|BRL|USD)\b/gi, '')
    .replace(/R\$/gi, '')
    .replace(/\$/g, '')
    .trim();

  if (!working) return null;

  let isNegative = false;
  if (working.startsWith('(') && working.endsWith(')')) {
    isNegative = true;
    working = working.slice(1, -1).trim();
  }
  if (working.startsWith('-')) {
    isNegative = true;
    working = working.slice(1).trim();
  } else if (working.endsWith('-')) {
    isNegative = true;
    working = working.slice(0, -1).trim();
  } else if (working.startsWith('+')) {
    working = working.slice(1).trim();
  }

  // Remove spaces used as thousands separators
  working = working.replace(/\s+/g, '');

  if (!/^[\d.,]+$/.test(working)) {
    return null;
  }

  const lastComma = working.lastIndexOf(',');
  const lastDot = working.lastIndexOf('.');
  let normalizedNumber: string;

  if (lastComma !== -1 && lastDot !== -1) {
    // Both separators present: whichever appears last is the decimal separator
    if (lastComma > lastDot) {
      normalizedNumber = working.replace(/\./g, '').replace(',', '.');
    } else {
      normalizedNumber = working.replace(/,/g, '');
    }
  } else if (lastComma !== -1) {
    const commaCount = (working.match(/,/g) ?? []).length;
    if (commaCount > 1) {
      normalizedNumber = working.replace(/,/g, '');
    } else {
      const [intPart, fracPart] = working.split(',');
      if (fracPart.length === 3 && intPart.length >= 1 && intPart.length <= 3) {
        // US thousands separator e.g. 1,200
        normalizedNumber = `${intPart}${fracPart}`;
      } else {
        // BR decimal separator e.g. 45,90 or 1234,5
        normalizedNumber = `${intPart}.${fracPart}`;
      }
    }
  } else if (lastDot !== -1) {
    const dotCount = (working.match(/\./g) ?? []).length;
    if (dotCount > 1) {
      // BR thousands separator e.g. 1.234.567
      normalizedNumber = working.replace(/\./g, '');
    } else {
      const [intPart, fracPart] = working.split('.');
      if (fracPart.length === 3 && intPart.length >= 1 && intPart.length <= 3) {
        // BR thousands separator e.g. 1.200
        normalizedNumber = `${intPart}${fracPart}`;
      } else {
        // US decimal separator e.g. 45.90 or 1234.56
        normalizedNumber = `${intPart}.${fracPart}`;
      }
    }
  } else {
    normalizedNumber = working;
  }

  const numeric = Number.parseFloat(normalizedNumber);
  if (!Number.isFinite(numeric)) return null;

  const cents = Math.round(numeric * 100);
  return isNegative ? -cents : cents;
}

function detectFormat(content: string, fileName: string): 'csv' | 'ofx' {
  const lowerName = fileName.trim().toLowerCase();
  if (lowerName.endsWith('.ofx') || lowerName.endsWith('.qfx')) {
    return 'ofx';
  }
  const head = content.slice(0, 4000).toUpperCase();
  if (head.includes('OFXHEADER:') || head.includes('<OFX>') || head.includes('<STMTTRN>')) {
    return 'ofx';
  }
  return 'csv';
}

function extractOfxTag(block: string, tagName: string): string | null {
  const regex = new RegExp(`<${tagName}\\b[^>]*>([^<\\r\\n]+)`, 'i');
  const match = block.match(regex);
  if (!match) return null;
  const cleaned = decodeXmlEntities(match[1].trim());
  return cleaned.length > 0 ? cleaned : null;
}

function parseOfxEntries(
  content: string,
  targetKind: 'account' | 'card',
  warnings: string[]
): RawParsedEntry[] {
  const entries: RawParsedEntry[] = [];
  const blocks: string[] = [];

  const closedRegex = /<STMTTRN\b[^>]*>([\s\S]*?)<\/STMTTRN>/gi;
  let match: RegExpExecArray | null = closedRegex.exec(content);
  while (match !== null) {
    blocks.push(match[1]);
    match = closedRegex.exec(content);
  }

  // Fallback for malformed SGML without closing </STMTTRN>
  if (blocks.length === 0 && /<STMTTRN\b/i.test(content)) {
    const parts = content.split(/<STMTTRN\b[^>]*>/i).slice(1);
    for (const part of parts) {
      const endIdx = part.search(/<\/BANKTRANLIST>|<\/CCSTMTRS>|<\/STMTRS>|<\/OFX>/i);
      blocks.push(endIdx >= 0 ? part.slice(0, endIdx) : part);
    }
  }

  if (blocks.length === 0) {
    warnings.push('Nenhum bloco <STMTTRN> foi encontrado no arquivo OFX.');
    return entries;
  }

  let skippedCount = 0;

  for (const block of blocks) {
    const dtPosted = extractOfxTag(block, 'DTPOSTED') ?? extractOfxTag(block, 'DTUSER');
    const trnAmt = extractOfxTag(block, 'TRNAMT');
    const trnType = extractOfxTag(block, 'TRNTYPE')?.toUpperCase() ?? '';
    const memo = extractOfxTag(block, 'MEMO');
    const name = extractOfxTag(block, 'NAME');

    if (!dtPosted || !trnAmt) {
      skippedCount += 1;
      continue;
    }

    const dateISO = parseFlexibleDate(dtPosted);
    const signedAmountCents = parseSignedAmountToCents(trnAmt);

    if (!dateISO || signedAmountCents === null || signedAmountCents === 0) {
      skippedCount += 1;
      continue;
    }

    let description = '';
    if (name && memo) {
      const normName = normalizeText(name);
      const normMemo = normalizeText(memo);
      if (normMemo.includes(normName)) {
        description = memo;
      } else if (normName.includes(normMemo)) {
        description = name;
      } else {
        description = `${name} - ${memo}`;
      }
    } else {
      description = memo ?? name ?? 'Lançamento OFX';
    }

    description = description.replace(/\s+/g, ' ').trim();

    let explicitType: 'income' | 'expense' | undefined;
    if (targetKind === 'card') {
      // Standard OFX credit card exports use TRNTYPE DEBIT/POS/FEE with negative TRNAMT,
      // while some converters keep positive TRNAMT for charges.
      if (['DEBIT', 'POS', 'FEE', 'SRVCHG', 'ATM', 'PAYMENT', 'REPEATPMT'].includes(trnType)) {
        explicitType = 'expense';
      } else if (['CREDIT', 'DEP', 'INT', 'DIV'].includes(trnType)) {
        explicitType = 'income';
      } else {
        explicitType = signedAmountCents >= 0 ? 'expense' : 'income';
      }
    } else {
      explicitType = signedAmountCents < 0 ? 'expense' : 'income';
    }

    entries.push({
      dateISO,
      description,
      signedAmountCents,
      explicitType,
      rawLine: block.replace(/\s+/g, ' ').trim().slice(0, 240),
    });
  }

  if (skippedCount > 0) {
    warnings.push(
      `${skippedCount} registro(s) OFX ignorado(s) por data inválida, valor zerado ou campos incompletos.`
    );
  }

  return entries;
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];

    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (ch === delimiter && !inQuotes) {
      fields.push(current.trim());
      current = '';
      continue;
    }

    current += ch;
  }

  fields.push(current.trim());
  return fields;
}

function countDelimiterOutsideQuotes(line: string, delimiter: string): number {
  let count = 0;
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      count += 1;
    }
  }
  return count;
}

function detectCsvDelimiter(lines: string[]): string {
  const sample = lines.slice(0, 20);
  let semicolonScore = 0;
  let commaScore = 0;
  let tabScore = 0;

  for (const line of sample) {
    const sc = countDelimiterOutsideQuotes(line, ';');
    const cm = countDelimiterOutsideQuotes(line, ',');
    const tb = countDelimiterOutsideQuotes(line, '\t');
    if (sc >= 2) semicolonScore += sc;
    if (cm >= 2) commaScore += cm;
    if (tb >= 2) tabScore += tb;
  }

  if (semicolonScore >= commaScore && semicolonScore >= tabScore && semicolonScore > 0) {
    return ';';
  }
  if (tabScore > commaScore && tabScore > semicolonScore) {
    return '\t';
  }
  return ',';
}

interface CsvColumnMap {
  headerRowIndex: number;
  dateCol: number;
  descCol: number;
  secondaryDescCol: number;
  amountCol: number;
  debitCol: number;
  creditCol: number;
  typeCol: number;
}

function matchesAny(value: string, patterns: RegExp[]): boolean {
  return patterns.some((pattern) => pattern.test(value));
}

const DATE_HEADER_PATTERNS = [
  /^data\b/,
  /^date\b/,
  /^dt\b/,
  /\bdata\s*(lancamento|compra|transacao|movimento|movimentacao)\b/,
  /^dia$/,
];

const DESC_HEADER_PATTERNS = [
  /^descricao\b/,
  /^description\b/,
  /^title$/,
  /^titulo\b/,
  /^estabelecimento\b/,
  /^historico\b/,
  /^lancamento\b/,
  /^memo\b/,
  /^detalhe/,
  /^favorecido\b/,
  /^nome\b/,
  /^compra\b/,
];

const AMOUNT_HEADER_PATTERNS = [
  /^valor\b/,
  /^amount\b/,
  /^vlr\b/,
  /^quantia\b/,
  /^preco\b/,
  /^total\b/,
];

const DEBIT_HEADER_PATTERNS = [/^debito\b/, /^saida\b/, /^despesa\b/];
const CREDIT_HEADER_PATTERNS = [/^credito\b/, /^entrada\b/, /^receita\b/];
const TYPE_HEADER_PATTERNS = [/^tipo\b/, /^d\/c$/, /^natureza\b/, /^operacao\b/];

function detectCsvColumns(lines: string[], delimiter: string): CsvColumnMap | null {
  const maxScan = Math.min(lines.length, 20);

  for (let rowIdx = 0; rowIdx < maxScan; rowIdx += 1) {
    const cells = splitCsvLine(lines[rowIdx], delimiter).map(normalizeText);
    if (cells.length < 2) continue;

    let dateCol = -1;
    let descCol = -1;
    let secondaryDescCol = -1;
    let amountCol = -1;
    let debitCol = -1;
    let creditCol = -1;
    let typeCol = -1;

    for (let c = 0; c < cells.length; c += 1) {
      const cell = cells[c];
      if (!cell) continue;

      if (dateCol === -1 && matchesAny(cell, DATE_HEADER_PATTERNS)) {
        dateCol = c;
        continue;
      }

      if (amountCol === -1 && matchesAny(cell, AMOUNT_HEADER_PATTERNS)) {
        amountCol = c;
        continue;
      }

      if (debitCol === -1 && matchesAny(cell, DEBIT_HEADER_PATTERNS)) {
        debitCol = c;
        continue;
      }

      if (creditCol === -1 && matchesAny(cell, CREDIT_HEADER_PATTERNS)) {
        creditCol = c;
        continue;
      }

      if (typeCol === -1 && matchesAny(cell, TYPE_HEADER_PATTERNS)) {
        typeCol = c;
        continue;
      }

      if (matchesAny(cell, DESC_HEADER_PATTERNS)) {
        if (descCol === -1) {
          descCol = c;
        } else if (secondaryDescCol === -1) {
          secondaryDescCol = c;
        }
      }
    }

    const hasAmount = amountCol !== -1 || (debitCol !== -1 && creditCol !== -1);
    if (dateCol !== -1 && hasAmount) {
      // If description header wasn't matched explicitly, pick the first unused column
      if (descCol === -1) {
        for (let c = 0; c < cells.length; c += 1) {
          if (c !== dateCol && c !== amountCol && c !== debitCol && c !== creditCol && c !== typeCol) {
            descCol = c;
            break;
          }
        }
      }

      if (descCol !== -1) {
        return {
          headerRowIndex: rowIdx,
          dateCol,
          descCol,
          secondaryDescCol,
          amountCol,
          debitCol,
          creditCol,
          typeCol,
        };
      }
    }
  }

  return null;
}

function inferHeaderlessCsvColumns(lines: string[], delimiter: string): CsvColumnMap | null {
  for (let rowIdx = 0; rowIdx < Math.min(lines.length, 5); rowIdx += 1) {
    const cells = splitCsvLine(lines[rowIdx], delimiter);
    if (cells.length < 3) continue;

    const dateCol = cells.findIndex((cell) => parseFlexibleDate(cell) !== null);
    let amountCol = -1;
    for (let c = cells.length - 1; c >= 0; c -= 1) {
      if (c !== dateCol && parseSignedAmountToCents(cells[c]) !== null) {
        amountCol = c;
        break;
      }
    }
    const descCol = cells.findIndex((_, c) => c !== dateCol && c !== amountCol);

    if (dateCol !== -1 && amountCol !== -1 && descCol !== -1) {
      return {
        headerRowIndex: rowIdx - 1,
        dateCol,
        descCol,
        secondaryDescCol: -1,
        amountCol,
        debitCol: -1,
        creditCol: -1,
        typeCol: -1,
      };
    }
  }

  return null;
}

function parseCsvEntries(content: string, warnings: string[]): RawParsedEntry[] {
  const lines = content
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    warnings.push('Arquivo CSV vazio.');
    return [];
  }

  const delimiter = detectCsvDelimiter(lines);
  let columns = detectCsvColumns(lines, delimiter);

  if (!columns) {
    columns = inferHeaderlessCsvColumns(lines, delimiter);
    if (columns) {
      warnings.push(
        'Cabeçalho CSV não identificado automaticamente; colunas inferidas a partir dos dados.'
      );
    } else {
      warnings.push(
        'Não foi possível identificar as colunas de data, descrição e valor no CSV.'
      );
      return [];
    }
  }

  const entries: RawParsedEntry[] = [];
  let skippedRows = 0;

  for (let i = columns.headerRowIndex + 1; i < lines.length; i += 1) {
    const rawLine = lines[i];
    const cells = splitCsvLine(rawLine, delimiter);

    const rawDate = cells[columns.dateCol] ?? '';
    const dateISO = parseFlexibleDate(rawDate);
    if (!dateISO) {
      skippedRows += 1;
      continue;
    }

    const primaryDesc = (cells[columns.descCol] ?? '').replace(/\s+/g, ' ').trim();
    const secondaryDesc =
      columns.secondaryDescCol >= 0
        ? (cells[columns.secondaryDescCol] ?? '').replace(/\s+/g, ' ').trim()
        : '';

    let description = primaryDesc;
    if (primaryDesc && secondaryDesc) {
      const normP = normalizeText(primaryDesc);
      const normS = normalizeText(secondaryDesc);
      if (!normP.includes(normS) && !normS.includes(normP)) {
        description = `${primaryDesc} - ${secondaryDesc}`;
      } else {
        description = primaryDesc.length >= secondaryDesc.length ? primaryDesc : secondaryDesc;
      }
    } else if (!primaryDesc && secondaryDesc) {
      description = secondaryDesc;
    }

    if (!description) {
      description = 'Lançamento importado';
    }

    const normDesc = normalizeText(description);
    if (IGNORED_SUMMARY_PATTERNS.some((pattern) => pattern.test(normDesc))) {
      continue;
    }

    let signedAmountCents: number | null = null;
    if (columns.amountCol >= 0) {
      signedAmountCents = parseSignedAmountToCents(cells[columns.amountCol] ?? '');
    } else if (columns.debitCol >= 0 || columns.creditCol >= 0) {
      const debitVal =
        columns.debitCol >= 0 ? parseSignedAmountToCents(cells[columns.debitCol] ?? '') : null;
      const creditVal =
        columns.creditCol >= 0 ? parseSignedAmountToCents(cells[columns.creditCol] ?? '') : null;
      if (debitVal !== null && debitVal !== 0) {
        signedAmountCents = -Math.abs(debitVal);
      } else if (creditVal !== null && creditVal !== 0) {
        signedAmountCents = Math.abs(creditVal);
      }
    }

    if (signedAmountCents === null || signedAmountCents === 0) {
      skippedRows += 1;
      continue;
    }

    let explicitType: 'income' | 'expense' | undefined;
    if (columns.typeCol >= 0) {
      const rawType = normalizeText(cells[columns.typeCol] ?? '');
      if (rawType === 'd' || rawType.includes('debito') || rawType.includes('saida')) {
        explicitType = 'expense';
      } else if (rawType === 'c' || rawType.includes('credito') || rawType.includes('entrada')) {
        explicitType = 'income';
      }
    }

    entries.push({
      dateISO,
      description,
      signedAmountCents,
      explicitType,
      rawLine: rawLine.slice(0, 240),
    });
  }

  if (skippedRows > 0) {
    warnings.push(
      `${skippedRows} linha(s) do CSV ignorada(s) por não conterem data ou valor válido.`
    );
  }

  return entries;
}

function isCardInvoicePayment(description: string): boolean {
  const norm = normalizeText(description);
  return CARD_PAYMENT_PATTERNS.some((pattern) => norm.includes(pattern));
}

function resolveCategoryId(
  description: string,
  type: 'income' | 'expense',
  categories: Category[]
): string {
  const normDesc = normalizeText(description);
  const matchingTypeCategories = categories.filter((c) => c.type === type);

  // 1. Check keyword rules for the resolved transaction type
  for (const rule of CATEGORY_KEYWORD_RULES) {
    if (rule.type !== type) continue;
    if (rule.keywords.some((kw) => normDesc.includes(kw))) {
      const found = matchingTypeCategories.find(
        (c) => normalizeText(c.slug) === rule.slug || normalizeText(c.name) === rule.slug
      );
      if (found) return found.id;
    }
  }

  // 2. Check direct match against any custom category name/slug
  for (const cat of matchingTypeCategories) {
    const normName = normalizeText(cat.name);
    const normSlug = normalizeText(cat.slug);
    if ((normName.length >= 4 && normDesc.includes(normName)) || (normSlug.length >= 4 && normDesc.includes(normSlug))) {
      return cat.id;
    }
  }

  // 3. Fallback to "outros" of the same type, or any "outros", or first category of the same type
  const outrosSameType = matchingTypeCategories.find(
    (c) => normalizeText(c.slug) === 'outros' || normalizeText(c.name) === 'outros'
  );
  if (outrosSameType) return outrosSameType.id;

  if (matchingTypeCategories.length > 0) {
    return matchingTypeCategories[0].id;
  }

  const anyOutros = categories.find(
    (c) => normalizeText(c.slug) === 'outros' || normalizeText(c.name) === 'outros'
  );
  if (anyOutros) return anyOutros.id;

  return categories[0]?.id ?? 'cat_outros';
}

function buildDuplicateKey(dateISO: string, amountCents: number, description: string): string {
  return `${dateISO}|${Math.abs(amountCents)}|${normalizeForDuplicate(description)}`;
}

export function parseBankStatement(
  fileContent: string,
  fileName: string,
  categories: Category[],
  existingTransactions: Transaction[],
  targetKind: 'account' | 'card'
): StatementParseResult {
  const cleanedContent = stripBom(fileContent ?? '');
  const format = detectFormat(cleanedContent, fileName ?? '');
  const warnings: string[] = [];

  if (!cleanedContent.trim()) {
    return {
      format,
      items: [],
      duplicatesCount: 0,
      warnings: ['O arquivo enviado está vazio.'],
    };
  }

  const rawEntries =
    format === 'ofx'
      ? parseOfxEntries(cleanedContent, targetKind, warnings)
      : parseCsvEntries(cleanedContent, warnings);

  const existingKeys = new Set<string>();
  for (const tx of existingTransactions) {
    existingKeys.add(buildDuplicateKey(tx.dateISO, tx.amountCents, tx.description));
  }

  let duplicatesCount = 0;
  let cardPaymentsCount = 0;

  const items: ImportedTransactionCandidate[] = rawEntries.map((entry, index) => {
    const amountCents = Math.abs(entry.signedAmountCents);

    let type: 'income' | 'expense';
    if (entry.explicitType) {
      type = entry.explicitType;
    } else if (targetKind === 'card') {
      // Em faturas CSV (ex: Nubank), compras costumam vir positivas e pagamentos/estornos negativos
      type = entry.signedAmountCents >= 0 ? 'expense' : 'income';
    } else {
      // Em conta bancária, negativo = despesa e positivo = receita
      type = entry.signedAmountCents < 0 ? 'expense' : 'income';
    }

    const dupKey = buildDuplicateKey(entry.dateISO, amountCents, entry.description);
    const isDuplicate = existingKeys.has(dupKey);
    if (isDuplicate) {
      duplicatesCount += 1;
    }

    const isInvoicePayment = targetKind === 'card' && isCardInvoicePayment(entry.description);
    if (isInvoicePayment) {
      cardPaymentsCount += 1;
    }

    const selected = !isDuplicate && !isInvoicePayment;
    const categoryId = resolveCategoryId(entry.description, type, categories);

    return {
      id: `imp_${index + 1}_${entry.dateISO}_${amountCents}`,
      dateISO: entry.dateISO,
      description: entry.description,
      amountCents,
      type,
      categoryId,
      isDuplicate,
      selected,
      rawLine: entry.rawLine,
    };
  });

  if (cardPaymentsCount > 0) {
    warnings.push(
      `${cardPaymentsCount} pagamento(s) de fatura detectado(s) e desmarcado(s) automaticamente para evitar duplicidade com a conta bancária.`
    );
  }

  if (duplicatesCount > 0) {
    warnings.push(
      `${duplicatesCount} lançamento(s) já existente(s) detectado(s) como duplicata e desmarcado(s) automaticamente.`
    );
  }

  if (items.length === 0 && warnings.length === 0) {
    warnings.push('Nenhum lançamento válido encontrado no arquivo.');
  }

  return {
    format,
    items,
    duplicatesCount,
    warnings,
  };
}
