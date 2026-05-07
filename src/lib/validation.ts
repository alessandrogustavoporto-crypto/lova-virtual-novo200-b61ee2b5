// Utilitários de validação e máscara para campos de cadastro de cliente.
// Compartilhado entre formulário de cadastro (Auth) e edição (MyAccount).

// ---------- Nome ----------
export function sanitizeName(value: string): string {
  // Remove números e símbolos. Mantém letras (com acentos), cedilha, espaços, hífen e apóstrofo.
  return value.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ\s'-]/g, "").replace(/\s{2,}/g, " ");
}

export function validateFullName(value: string): string | null {
  const cleaned = sanitizeName(value).trim();
  if (cleaned.length < 3) return "Nome deve ter pelo menos 3 caracteres";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length < 2) return "Informe nome e sobrenome";
  if (parts[parts.length - 1].length < 2) return "Sobrenome muito curto";
  return null;
}

// ---------- CPF ----------
export function onlyDigits(value: string): string {
  return value.replace(/\D/g, "");
}

export function maskCPF(value: string): string {
  const d = onlyDigits(value).slice(0, 11);
  return d
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1-$2");
}

export function maskCNPJ(value: string): string {
  const d = onlyDigits(value).slice(0, 14);
  return d
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d)/, "$1-$2");
}

export function validateCPF(value: string): string | null {
  const cpf = onlyDigits(value);
  if (cpf.length !== 11) return "CPF deve ter 11 dígitos";
  if (/^(\d)\1{10}$/.test(cpf)) return "CPF inválido";

  const calcCheck = (base: string, factor: number): number => {
    let sum = 0;
    for (let i = 0; i < base.length; i++) {
      sum += parseInt(base[i], 10) * (factor - i);
    }
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };

  const d1 = calcCheck(cpf.slice(0, 9), 10);
  const d2 = calcCheck(cpf.slice(0, 10), 11);
  if (d1 !== parseInt(cpf[9], 10) || d2 !== parseInt(cpf[10], 10)) {
    return "CPF inválido";
  }
  return null;
}

export function validateCNPJ(value: string): string | null {
  const cnpj = onlyDigits(value);
  if (cnpj.length !== 14) return "CNPJ deve ter 14 dígitos";
  if (/^(\d)\1{13}$/.test(cnpj)) return "CNPJ inválido";

  const calc = (base: string, weights: number[]): number => {
    const sum = base.split("").reduce((acc, n, i) => acc + parseInt(n, 10) * weights[i], 0);
    const rest = sum % 11;
    return rest < 2 ? 0 : 11 - rest;
  };

  const w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const w2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const d1 = calc(cnpj.slice(0, 12), w1);
  const d2 = calc(cnpj.slice(0, 13), w2);
  if (d1 !== parseInt(cnpj[12], 10) || d2 !== parseInt(cnpj[13], 10)) {
    return "CNPJ inválido";
  }
  return null;
}

// ---------- CEP ----------
export function maskCEP(value: string): string {
  const d = onlyDigits(value).slice(0, 8);
  return d.replace(/^(\d{5})(\d)/, "$1-$2");
}

export function validateCEP(value: string): string | null {
  const cep = onlyDigits(value);
  if (cep.length !== 8) return "CEP deve ter 8 dígitos";
  return null;
}

export interface ViaCepResult {
  street?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
}

export async function fetchAddressByCEP(value: string): Promise<ViaCepResult | null> {
  const cep = onlyDigits(value);
  if (cep.length !== 8) return null;
  try {
    const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.erro) return null;
    return {
      street: data.logradouro || "",
      neighborhood: data.bairro || "",
      city: data.localidade || "",
      state: data.uf || "",
    };
  } catch {
    return null;
  }
}

// ---------- E-mail ----------
const EMAIL_RE = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, "");
}

export function validateEmail(value: string): string | null {
  const email = normalizeEmail(value);
  if (!email) return "E-mail é obrigatório";
  if (!EMAIL_RE.test(email)) return "E-mail inválido";
  return null;
}

// ---------- Telefone ----------
export function maskPhone(value: string): string {
  const d = onlyDigits(value).slice(0, 11);
  if (d.length <= 10) {
    return d
      .replace(/^(\d{2})(\d)/, "($1) $2")
      .replace(/(\d{4})(\d)/, "$1-$2");
  }
  return d
    .replace(/^(\d{2})(\d)/, "($1) $2")
    .replace(/(\d{5})(\d)/, "$1-$2");
}

export function validatePhone(value: string, required = false): string | null {
  const phone = onlyDigits(value);
  if (!phone) return required ? "Telefone é obrigatório" : null;
  if (phone.length < 10 || phone.length > 11) return "Telefone deve ter 10 ou 11 dígitos";
  const dddFirst = phone[0];
  if (dddFirst === "0" || dddFirst === "1") return "DDD inválido";
  return null;
}
