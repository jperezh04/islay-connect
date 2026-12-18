---
name: "Islay Connect"
description: "Sistema de diseño B2B SaaS 'Arquitectura Costera de Mollendo' para la plataforma de articulación comercial territorial en Mollendo, Islay, Arequipa, Perú."
---

## Overview

**Islay Connect** es una plataforma B2B SaaS de articulación comercial territorial que conecta capacidades de proveedores locales en Mollendo e Islay (Arequipa, Perú) con demandas empresariales mediante matching inteligente y agrupaciones colaborativas.

El sistema visual adopta la **"Arquitectura Costera de Mollendo"**: precisión SaaS B2B inspirada en Linear y Stripe con calidez costera auténtica:
- **Claridad estructural**: mucho espacio en blanco, retícula precisa y jerarquía tipográfica nítida.
- **Superficies Arena Costera y Caliza**: fondo `#FAF8F4`, tarjetas blancas (`#FFFFFF`) delimitadas por bordes finos de `1px` en Caliza (`#E5E0D8`) sin sombras pesadas ni gradientes llamativos.
- **Identidad Muy Mollendo**: Azul Pacífico Muelle (`#0B2545`) para autoridad B2B y CTAs principales; Terracota Casona Mollendina (`#C85A32`) para acentos de marca, micro-indicadores de territorio e hitos clave; Verde Valle de Tambo (`#0F5C58`) para identidad productiva de Islay; Turquesa Espuma (`#06B6D4`) reservado para el Matching Colaborativo y barras de cobertura.
- **Iconografía**: Únicamente iconos lineales minimalistas estilo Lucide mediante `<svg>` inline (`stroke-width="1.75"`). Cero emojis.

## Colors

La paleta **"Muy Mollendo"** preserva los hex exactos de marca junto con contenedores accesibles (>= 4.5:1 WCAG AA):

```yaml
colors:
  primary: "#0B2545"
  on-primary: "#FFFFFF"
  primary-hover: "#143661"
  primary-container: "#EBF0F7"
  on-primary-container: "#0B2545"
  secondary: "#0F5C58"
  on-secondary: "#FFFFFF"
  secondary-hover: "#0A4643"
  secondary-container: "#E6F4F3"
  on-secondary-container: "#0F5C58"
  terracotta: "#C85A32"
  terracotta-container: "#FDF1EC"
  on-terracotta-container: "#8C3618"
  accent: "#06B6D4"
  on-accent: "#001F26"
  accent-container: "#D8F6FF"
  on-accent-container: "#004E5C"
  surface: "#FAF8F4"
  on-surface: "#0B2545"
  surface-card: "#FFFFFF"
  on-surface-card: "#0B2545"
  surface-subtle: "#F3EFE8"
  on-surface-variant: "#475569"
  on-surface-muted: "#64748B"
  outline: "#E5E0D8"
  outline-strong: "#D1C9BC"
  success: "#0F5C58"
  on-success: "#FFFFFF"
  warning: "#AD5E05"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
```

## Typography

Jerarquía técnica y cálida con **Space Grotesk** para titulares, **Plus Jakarta Sans** para cuerpo e interfaz en español, y **JetBrains Mono** con `tabular-nums` para puntajes, montos en `S/`, RUC, capacidades y coordenadas geográficas.

Uso de iconos: **Inline SVG estilo Lucide únicamente** (`stroke="currentColor"`, `stroke-width="1.75"`). No cargar Material Symbols ni usar emojis.

```yaml
typography:
  display-lg:
    fontFamily: "Space Grotesk"
    fontSize: 48px
    fontWeight: 700
    lineHeight: 54px
    letterSpacing: -1.2px
  display-lg-mobile:
    fontFamily: "Space Grotesk"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.6px
  headline-lg:
    fontFamily: "Space Grotesk"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.6px
  headline-md:
    fontFamily: "Space Grotesk"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.3px
  title-md:
    fontFamily: "Space Grotesk"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.2px
  body-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: -0.1px
  body-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 19px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Retícula fija centrada con ancho máximo de `1200px` (`max-w-[1200px]`) para escritorio y retícula fluida de 1 columna en móvil (`390px`), construida sobre una escala base estricta de `4px` / `8px`. Generoso espacio negativo entre secciones (`64px` a `80px`) para mantener la densidad técnica sin saturación visual.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 64px
  page-margin: 24px
```

## Elevation & Depth

Superficies **planas y arquitectónicas** inspiradas en Linear y Vercel:
- Sin sombras pesadas ni efectos de desenfoque (`backdrop-blur` prohibido en tarjetas y encabezados).
- Separación mediante contraste sutil entre el fondo (`#F8FAFC`) y las tarjetas (`#FFFFFF`), reforzada con bordes nítidos de `1px` (`#E2E8F0`).
- Estados hover mediante transición de borde (`#CBD5E1`) o tinte de superficie (`#F1F5F9`), nunca mediante elevación exagerada.

## Shapes

Geometría precisa y corporativa: radios contenidos que transmiten rigor técnico sin rigidez excesiva.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 10px
  lg: 12px
  xl: 16px
  full: 9999px
```

## Motion & Micro-interaction

Transiciones rápidas y sobrias (`150ms`–`200ms`) solo en `color`, `background-color`, `border-color`, `opacity` y `transform`. Sin animaciones decorativas en bucle ni puntos pulsantes.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tono**: Técnico, sobrio, directo y verificable. Evitar hipérboles comerciales o promesas irreales sobre infraestructura futura (el Megapuerto de Corío no debe presentarse como ya construido).
- **Idioma y moneda**: Español corporativo de Perú; montos expresados siempre en Soles peruanos (`S/`).
- **Transparencia demostrativa**: Todo ejemplo de demanda, agrupación o indicador de plataforma debe llevar etiqueta explícita de `"Datos demostrativos"` o `"Escenario demostrativo de plataforma"`.
- **Acciones claras**: Botones con verbos concretos ("Registrarme como Proveedor", "Ingresar como Empresa", "Explorar escenario demo").

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
