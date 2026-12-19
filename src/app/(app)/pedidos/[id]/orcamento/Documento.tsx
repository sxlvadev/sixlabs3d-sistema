import path from "node:path";
import { Document, Font, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

const fontes = path.join(process.cwd(), "assets", "fontes");
Font.register({
  family: "Montserrat",
  fonts: [
    { src: path.join(fontes, "Montserrat-Regular.ttf") },
    { src: path.join(fontes, "Montserrat-Bold.ttf"), fontWeight: "bold" },
  ],
});
Font.registerHyphenationCallback((palavra) => [palavra]);

export type DadosOrcamento = {
  numero: number;
  emissao: string; // dd/mm/aaaa
  validade: string;
  validadeDias: number;
  prazoDias: number;
  entrega: string | null;
  cliente: { nome: string; whatsapp: string | null; documento: string | null } | null;
  itens: { descricao: string; cores?: string; quantidade: number; preco: number }[];
  subtotal: number;
  desconto: number;
  total: number;
  observacoes: string | null;
  logo: Buffer;
  pixQr: Buffer;
};

const ROXO = "#7137C8";
const CINZA = "#434343";
const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const s = StyleSheet.create({
  pagina: { padding: 36, fontSize: 10, color: CINZA, fontFamily: "Montserrat" },
  topo: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderBottom: `2 solid ${ROXO}`, paddingBottom: 12 },
  logo: { width: 150 },
  empresa: { textAlign: "right", fontSize: 8.5, lineHeight: 1.4 },
  titulo: { marginTop: 18, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  h1: { fontSize: 18, fontWeight: "bold", color: ROXO },
  meta: { fontSize: 9, textAlign: "right", lineHeight: 1.4 },
  caixa: { marginTop: 14, padding: 10, backgroundColor: "#F4F0FB", borderRadius: 4 },
  rotulo: { fontSize: 7.5, color: "#888", textTransform: "uppercase", marginBottom: 2 },
  negrito: { fontWeight: "bold" },
  tabela: { marginTop: 16 },
  linhaCab: { flexDirection: "row", backgroundColor: ROXO, color: "white", paddingVertical: 6, paddingHorizontal: 8, fontWeight: "bold", fontSize: 9 },
  linha: { flexDirection: "row", paddingVertical: 7, paddingHorizontal: 8, borderBottom: "0.5 solid #ddd" },
  cDesc: { flex: 1 },
  cQtd: { width: 40, textAlign: "center" },
  cUn: { width: 75, textAlign: "right" },
  cTot: { width: 80, textAlign: "right" },
  totais: { marginTop: 10, alignSelf: "flex-end", width: 220 },
  linhaTot: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 3 },
  total: { flexDirection: "row", justifyContent: "space-between", marginTop: 4, padding: 8, backgroundColor: ROXO, color: "white", fontWeight: "bold", fontSize: 12, borderRadius: 4 },
  condicoes: { marginTop: 22, lineHeight: 1.5 },
  pix: { marginTop: 18, padding: 10, flexDirection: "row", alignItems: "center", backgroundColor: "#F4F0FB", borderRadius: 4 },
  pixQr: { width: 96, height: 96, marginRight: 14 },
  rodape: { position: "absolute", bottom: 24, left: 36, right: 36, textAlign: "center", fontSize: 8, color: "#999", borderTop: "0.5 solid #ddd", paddingTop: 6 },
});

export function DocumentoOrcamento({ d }: { d: DadosOrcamento }) {
  return (
    <Document title={`Orçamento #${d.numero} - SixLabs3D`} author="SixLabs3D">
      <Page size="A4" style={s.pagina}>
        <View style={s.topo}>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          <Image src={d.logo} style={s.logo} />
          <View style={s.empresa}>
            <Text style={s.negrito}>SixLabs3D · Impressão 3D</Text>
            <Text>CNPJ 65.665.472/0001-09</Text>
            <Text>WhatsApp (98) 98771-0974</Text>
            <Text>sixlab3d@gmail.com</Text>
            <Text>São Luís - MA</Text>
          </View>
        </View>

        <View style={s.titulo}>
          <Text style={s.h1}>Orçamento #{d.numero}</Text>
          <View style={s.meta}>
            <Text>Emitido em {d.emissao}</Text>
            <Text>Válido até {d.validade}</Text>
          </View>
        </View>

        {d.cliente && (
          <View style={s.caixa}>
          <Text style={s.rotulo}>Cliente</Text>
          <Text style={s.negrito}>{d.cliente.nome}</Text>
          {d.cliente.whatsapp && <Text>WhatsApp {d.cliente.whatsapp}</Text>}
          {d.cliente.documento && <Text>CNPJ {d.cliente.documento}</Text>}
        </View>
        )}

        <View style={s.tabela}>
          <View style={s.linhaCab}>
            <Text style={s.cDesc}>Descrição</Text>
            <Text style={s.cQtd}>Qtd</Text>
            <Text style={s.cUn}>Unitário</Text>
            <Text style={s.cTot}>Total</Text>
          </View>
          {d.itens.map((i, n) => (
            <View key={n} style={s.linha} wrap={false}>
              <View style={s.cDesc}>
                <Text>{i.descricao}</Text>
                {i.cores ? <Text style={{ fontSize: 8, color: "#777777", marginTop: 1 }}>Cor: {i.cores}</Text> : null}
              </View>
              <Text style={s.cQtd}>{i.quantidade}</Text>
              <Text style={s.cUn}>{brl(i.preco)}</Text>
              <Text style={s.cTot}>{brl(i.preco * i.quantidade)}</Text>
            </View>
          ))}
        </View>

        <View style={s.totais}>
          {d.desconto > 0 && (
            <>
              <View style={s.linhaTot}>
                <Text>Subtotal</Text>
                <Text>{brl(d.subtotal)}</Text>
              </View>
              <View style={s.linhaTot}>
                <Text>Desconto</Text>
                <Text>- {brl(d.desconto)}</Text>
              </View>
            </>
          )}
          <View style={s.total}>
            <Text>Total</Text>
            <Text>{brl(d.total)}</Text>
          </View>
        </View>

        <View style={s.condicoes}>
          <Text style={s.rotulo}>Condições</Text>
          <Text>• Pagamento via PIX.</Text>
          <Text>
            • Prazo de produção: {d.prazoDias} dias após a aprovação
            {d.entrega ? ` (entrega prevista: ${d.entrega})` : ""}.
          </Text>
          <Text>• Orçamento válido por {d.validadeDias} dias.</Text>
          {d.observacoes && (
            <>
              <Text style={[s.rotulo, { marginTop: 10 }]}>Observações</Text>
              <Text>{d.observacoes}</Text>
            </>
          )}
        </View>

        <View style={s.pix} wrap={false}>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          <Image src={d.pixQr} style={s.pixQr} />
          <View style={{ flex: 1, lineHeight: 1.4 }}>
            <Text style={{ fontSize: 12, fontWeight: "bold", color: ROXO }}>Pague com PIX</Text>
            <Text>Aponte a câmera do app do seu banco para o código e digite o valor.</Text>
            <Text style={{ marginTop: 4 }}>
              Chave PIX (CNPJ): <Text style={s.negrito}>65.665.472/0001-09</Text>
            </Text>
          </View>
        </View>

        <Text style={s.rodape} fixed>
          SixLabs3D · CNPJ 65.665.472/0001-09 · (98) 98771-0974 · sixlab3d@gmail.com
        </Text>
      </Page>
    </Document>
  );
}
