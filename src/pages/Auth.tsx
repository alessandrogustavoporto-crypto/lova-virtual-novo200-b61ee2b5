import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { User, Lock, Mail, Phone, FileText, Award, MapPin, Building2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import {
  sanitizeName, validateFullName,
  onlyDigits, maskCPF, maskCNPJ, validateCPF, validateCNPJ,
  maskCEP, validateCEP, fetchAddressByCEP,
  normalizeEmail, validateEmail,
  maskPhone, validatePhone,
} from "@/lib/validation";

export default function Auth() {
  const { signIn, signUp, user, loading } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<"login" | "cadastro">("login");
  const [prefillLoginEmail, setPrefillLoginEmail] = useState("");

  useEffect(() => {
    if (!loading && user) {
      navigate("/minha-conta", { replace: true });
    }
  }, [loading, user, navigate]);

  if (loading) return null;
  if (user) {
    return (
      <main className="container mx-auto flex items-center justify-center px-4 py-12">
        <p className="text-sm text-muted-foreground">Redirecionando...</p>
      </main>
    );
  }

  return (
    <main className="container mx-auto flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-[358px] rounded-xl border bg-card p-6 shadow-lg">
        <div className="flex flex-col items-center gap-2 mb-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg hero-gradient text-primary-foreground font-bold text-xl">M</div>
          <h1 className="text-xl font-bold text-foreground">Dental Muller</h1>
          <p className="text-sm text-muted-foreground">Acesse sua conta</p>
        </div>

        <Tabs value={tab} onValueChange={(v) => setTab(v as "login" | "cadastro")} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="login">Login</TabsTrigger>
            <TabsTrigger value="cadastro">Cadastro</TabsTrigger>
          </TabsList>

          <TabsContent value="login">
            <LoginForm
              onLogin={signIn}
              onSuccess={() => navigate("/minha-conta")}
              prefillEmail={prefillLoginEmail}
            />
          </TabsContent>

          <TabsContent value="cadastro">
            <SignupForm
              onSignup={signUp}
              onSuccess={() => navigate("/minha-conta")}
              onEmailAlreadyExists={(email) => {
                setPrefillLoginEmail(email);
                setTab("login");
              }}
            />
          </TabsContent>
        </Tabs>
      </div>
    </main>
  );
}

function LoginForm({ onLogin, onSuccess, prefillEmail }: { onLogin: (e: string, p: string) => Promise<{ error: string | null }>; onSuccess: () => void; prefillEmail?: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (prefillEmail) setEmail(prefillEmail);
  }, [prefillEmail]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await onLogin(email, password);
    setLoading(false);
    if (error) {
      toast.error(error);
    } else {
      toast.success("Login realizado com sucesso!");
      onSuccess();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 mt-4">
      <div className="space-y-2">
        <Label>E-mail</Label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="seu@email.com" className="pl-10" required />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Senha</Label>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••" className="pl-10" required />
        </div>
      </div>
      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? "Entrando..." : "Entrar"}
      </Button>
    </form>
  );
}

function SignupForm({ onSignup, onSuccess, onEmailAlreadyExists }: {
  onSignup: (email: string, password: string, data: {
    name: string; cpfCnpj: string; cro: string; phone?: string;
    addressStreet?: string; addressComplement?: string; addressNeighborhood?: string; addressCity?: string; addressState?: string; addressZip?: string;
  }) => Promise<{ error: string | null }>;
  onSuccess: () => void;
  onEmailAlreadyExists?: (email: string) => void;
}) {
  const [isJuridico, setIsJuridico] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [cpfCnpj, setCpfCnpj] = useState("");
  const [cro, setCro] = useState("");
  const [phone, setPhone] = useState("");
  const [addressStreet, setAddressStreet] = useState("");
  const [addressComplement, setAddressComplement] = useState("");
  const [addressNeighborhood, setAddressNeighborhood] = useState("");
  const [addressCity, setAddressCity] = useState("");
  const [addressState, setAddressState] = useState("");
  const [addressZip, setAddressZip] = useState("");
  const [loading, setLoading] = useState(false);

  const [cepLoading, setCepLoading] = useState(false);

  const handleCepBlur = async () => {
    if (!addressZip) return;
    const err = validateCEP(addressZip);
    if (err) { toast.error(err); return; }
    setCepLoading(true);
    const result = await fetchAddressByCEP(addressZip);
    setCepLoading(false);
    if (!result) { toast.error("CEP não encontrado"); return; }
    if (result.street) setAddressStreet(result.street);
    if (result.neighborhood) setAddressNeighborhood(result.neighborhood);
    if (result.city) setAddressCity(result.city);
    if (result.state) setAddressState(result.state);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Nome / Razão Social
    if (!isJuridico) {
      const nameErr = validateFullName(name);
      if (nameErr) { toast.error(nameErr); return; }
    } else if (name.trim().length < 3) {
      toast.error("Razão Social deve ter pelo menos 3 caracteres");
      return;
    }

    // E-mail
    const emailErr = validateEmail(email);
    if (emailErr) { toast.error(emailErr); return; }

    // CPF / CNPJ
    if (!cpfCnpj.trim()) { toast.error(isJuridico ? "CNPJ é obrigatório" : "CPF é obrigatório"); return; }
    const docErr = isJuridico ? validateCNPJ(cpfCnpj) : validateCPF(cpfCnpj);
    if (docErr) { toast.error(docErr); return; }

    // CRO (apenas pessoa física)
    if (!isJuridico && !cro.trim()) { toast.error("CRO é obrigatório"); return; }

    // Telefone (opcional, mas se preenchido tem que ser válido)
    const phoneErr = validatePhone(phone, false);
    if (phoneErr) { toast.error(phoneErr); return; }

    // CEP (opcional, mas se preenchido tem que ser válido)
    if (addressZip) {
      const cepErr = validateCEP(addressZip);
      if (cepErr) { toast.error(cepErr); return; }
    }

    setLoading(true);

    const cleanDoc = onlyDigits(cpfCnpj);
    const cleanPhone = onlyDigits(phone);
    const cleanZip = onlyDigits(addressZip);
    const cleanName = isJuridico ? name.trim().replace(/\s{2,}/g, " ") : sanitizeName(name).trim();
    const cleanEmail = normalizeEmail(email);

    const { data: existing } = await supabase
      .from("customers")
      .select("id")
      .eq("cpf_cnpj", cleanDoc)
      .limit(1);
    if (existing && existing.length > 0) {
      toast.error("Este CPF/CNPJ já está cadastrado");
      setLoading(false);
      return;
    }

    const { error } = await onSignup(cleanEmail, password, {
      name: cleanName,
      cpfCnpj: cleanDoc,
      cro,
      phone: cleanPhone,
      addressStreet, addressComplement, addressNeighborhood, addressCity, addressState,
      addressZip: cleanZip,
    });
    setLoading(false);
    if (error) {
      const lower = error.toLowerCase();
      const isDuplicate = lower.includes("já existe") || lower.includes("já está cadastrado") || lower.includes("already");
      if (isDuplicate && onEmailAlreadyExists) {
        toast.error(error, {
          action: { label: "Ir para login", onClick: () => onEmailAlreadyExists(cleanEmail) },
          duration: 8000,
        });
      } else {
        toast.error(error);
      }
    } else {
      toast.success("Conta criada com sucesso!");
      onSuccess();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 mt-4">
      <div className="flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2">
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-muted-foreground" />
          <Label htmlFor="juridico-switch" className="cursor-pointer text-sm">
            Pessoa Jurídica (CNPJ)
          </Label>
        </div>
        <Switch
          id="juridico-switch"
          checked={isJuridico}
          onCheckedChange={(v) => { setIsJuridico(v); setCpfCnpj(""); }}
        />
      </div>
      <div className="space-y-2">
        <Label>{isJuridico ? "Razão Social" : "Nome Completo"}</Label>
        <div className="relative">
          <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={name}
            onChange={e => setName(isJuridico ? e.target.value : sanitizeName(e.target.value))}
            placeholder={isJuridico ? "Empresa LTDA" : "João Silva"}
            className="pl-10"
            required
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label>E-mail</Label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value.replace(/\s/g, "").toLowerCase())}
            placeholder="seu@email.com"
            className="pl-10"
            required
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Senha</Label>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Mínimo 6 caracteres" className="pl-10" required minLength={6} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label>{isJuridico ? "CNPJ *" : "CPF *"}</Label>
          <div className="relative">
            <FileText className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={isJuridico ? maskCNPJ(cpfCnpj) : maskCPF(cpfCnpj)}
              onChange={e => setCpfCnpj(onlyDigits(e.target.value).slice(0, isJuridico ? 14 : 11))}
              inputMode="numeric"
              maxLength={isJuridico ? 18 : 14}
              placeholder={isJuridico ? "00.000.000/0000-00" : "000.000.000-00"}
              className="pl-10"
              required
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label>{isJuridico ? "Inscrição Estadual" : "CRO *"}</Label>
          <div className="relative">
            <Award className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={cro}
              onChange={e => setCro(isJuridico ? onlyDigits(e.target.value) : e.target.value)}
              inputMode={isJuridico ? "numeric" : "text"}
              placeholder={isJuridico ? "000000000" : "CRO-BA 12345"}
              className="pl-10"
              required={!isJuridico}
            />
          </div>
        </div>
      </div>
      <div className="space-y-2">
        <Label>Telefone</Label>
        <div className="relative">
          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={maskPhone(phone)}
            onChange={e => setPhone(onlyDigits(e.target.value).slice(0, 11))}
            inputMode="numeric"
            maxLength={15}
            placeholder="(71) 99999-0000"
            className="pl-10"
          />
        </div>
      </div>

      {/* Address fields */}
      <div className="border-t pt-4">
        <p className="text-sm font-semibold text-foreground mb-3 flex items-center gap-1">
          <MapPin className="h-4 w-4" /> Endereço de Entrega
        </p>
        <div className="space-y-3">
          <div className="space-y-2">
            <Label>CEP</Label>
            <Input
              value={maskCEP(addressZip)}
              onChange={e => setAddressZip(onlyDigits(e.target.value).slice(0, 8))}
              onBlur={handleCepBlur}
              inputMode="numeric"
              maxLength={9}
              placeholder="40000-000"
              disabled={cepLoading}
            />
            {cepLoading && <p className="text-xs text-muted-foreground">Buscando endereço...</p>}
          </div>
          <div className="space-y-2">
            <Label>Rua / Logradouro</Label>
            <Input value={addressStreet} onChange={e => setAddressStreet(e.target.value)} placeholder="Rua das Flores, 123" />
          </div>
          <div className="space-y-2">
            <Label>Complemento</Label>
            <Input value={addressComplement} onChange={e => setAddressComplement(e.target.value)} placeholder="Apto, Sala, Bloco..." />
          </div>
          <div className="space-y-2">
            <Label>Bairro</Label>
            <Input value={addressNeighborhood} onChange={e => setAddressNeighborhood(e.target.value)} placeholder="Centro" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Cidade</Label>
              <Input value={addressCity} onChange={e => setAddressCity(e.target.value)} placeholder="Salvador" />
            </div>
            <div className="space-y-2">
              <Label>Estado</Label>
              <Input value={addressState} onChange={e => setAddressState(e.target.value.replace(/[^A-Za-zÀ-ÿ]/g, "").toUpperCase())} placeholder="BA" maxLength={2} />
            </div>
          </div>
        </div>
      </div>

      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? "Cadastrando..." : "Criar Conta"}
      </Button>
    </form>
  );
}
