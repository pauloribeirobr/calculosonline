/**
 * Mapa de ícone por calculadora e por categoria (F7), extraído do
 * `CalculatorIcon.tsx` no F42 para ser reusado pelo gerador de og-image, que
 * precisa dos mesmos glifos sem o wrapper visual do componente.
 *
 * Fica separado de `lib/identidadeVisual.ts` de propósito: aqui há componentes
 * React, e aquele arquivo é lido por `sitemap.ts`/`schema.ts` no server.
 */
import type { ComponentType, ReactElement, SVGProps } from 'react'
import {
  BanknotesIcon,
  BriefcaseIcon,
  BuildingLibraryIcon,
  BuildingStorefrontIcon,
  CakeIcon,
  CalculatorIcon,
  CalendarDaysIcon,
  ChartBarIcon,
  CircleStackIcon,
  ClockIcon,
  CreditCardIcon,
  DocumentChartBarIcon,
  DocumentTextIcon,
  FireIcon,
  GiftIcon,
  GiftTopIcon,
  HeartIcon,
  HomeModernIcon,
  IdentificationIcon,
  LifebuoyIcon,
  PercentBadgeIcon,
  PresentationChartLineIcon,
  ReceiptPercentIcon,
  ScaleIcon,
  ShieldCheckIcon,
  SunIcon,
  TagIcon,
  UserMinusIcon,
  WalletIcon,
} from '@heroicons/react/24/outline'
import type { CategoriaCalc, IconeCalculadora } from '@/lib/identidadeVisual'

export type HeroIcon = ComponentType<SVGProps<SVGSVGElement>>

export const calculatorIcons: Record<IconeCalculadora, HeroIcon> = {
  rescisao: DocumentTextIcon,
  ferias: SunIcon,
  decimoTerceiro: GiftIcon,
  horaExtra: ClockIcon,
  fgts: BanknotesIcon,
  // F99: pessoa saindo, porque o benefício é de quem foi demitido.
  seguroDesemprego: UserMinusIcon,
  // F100: o presente visto de cima, para não repetir o glifo do 13º (GiftIcon).
  abonoSalarial: GiftTopIcon,
  // F101: o bolo de aniversário, porque a regra é a da idade.
  aposentadoria: CakeIcon,
  salarioLiquido: BriefcaseIcon,
  inss: ShieldCheckIcon,
  irrf: ReceiptPercentIcon,
  irpf: DocumentChartBarIcon,
  dasMei: IdentificationIcon,
  porcentagem: PercentBadgeIcon,
  jurosCompostos: PresentationChartLineIcon,
  emprestimo: CreditCardIcon,
  financiamento: HomeModernIcon,
  cdb: CircleStackIcon,
  poupanca: WalletIcon,
  tesouroDireto: BuildingLibraryIcon,
  // F83: boia, porque o produto é a reserva de emergência.
  tesouroReserva: LifebuoyIcon,
  imc: ScaleIcon,
  calorias: FireIcon,
  margemLucro: TagIcon,
  datas: CalendarDaysIcon,
  // F73: a conta, porque o relógio já é da hora extra e da categoria.
  horas: CalculatorIcon,
}

export const categoryIcons: Record<CategoriaCalc, HeroIcon> = {
  trabalhista: BriefcaseIcon,
  impostos: ReceiptPercentIcon,
  financeiro: BanknotesIcon,
  investimentos: ChartBarIcon,
  saude: HeartIcon,
  negocios: BuildingStorefrontIcon,
  // Relógio na categoria, calendário na calculadora de datas — o par cobre as
  // duas metades de "Tempo" sem repetir o mesmo glifo em dois níveis.
  tempo: ClockIcon,
}

/**
 * Devolve o `<svg>` intrínseco de um Heroicon, pronto para o Satori (motor do
 * `ImageResponse` que gera as og-images no F42).
 *
 * O Satori **não renderiza componentes `forwardRef`**, que é exatamente o que
 * os Heroicons são — passar `<Icone />` direto produz um quadro vazio, sem
 * erro nenhum. Desembrulhar o `render` entrega a árvore `svg > path`, que o
 * Satori entende. Serializar com `react-dom/server` seria a alternativa
 * óbvia, mas o Next proíbe esse import dentro de `app/`.
 */
type HeroIconForwardRef = {
  render: (props: SVGProps<SVGSVGElement>, ref: null) => ReactElement
}

export function glifoHeroicon(
  Icone: HeroIcon,
  { cor, tamanho }: { cor: string; tamanho: number },
): ReactElement {
  const { render } = Icone as unknown as HeroIconForwardRef
  return render(
    {
      width: tamanho,
      height: tamanho,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: cor,
      strokeWidth: 1.5,
    },
    null,
  )
}
