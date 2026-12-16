# hmje-svg

훈민정음(HMJE)으로 만든 앱에서 SVG 아이콘과 그림을 그리는 작은 엔진입니다. 전부 HMJE로 썼습니다.

**한국어** · [English](#english) · [Português](#português)

![데모](docs/gallery.png)

개인이 만든 비공식 프로젝트이며 Semtle Inc.와 관계가 없습니다. 컴파일러, 표준 라이브러리, IDE의 코드는 들어 있지 않습니다.

## 쓰는 법

`Sources/SvgEngine` 폴더를 프로젝트에 넣고, `Project.hmjep`에 모듈을 더합니다(이 저장소의 `Project.hmjep` 참고).

```hmje
SvgEngine를 가져온다.

SVG화면의
    svg는 "<svg viewBox='0 0 24 24'><rect x='5' y='5' width='14' height='14' rx='3' fill='currentColor'/></svg>"이고,
    크기는 24이고,
    색은 색상HEX("#C2255C")이고,
    회전각도는 45.0이다.
```

| 속성 | |
| --- | --- |
| `크기` | 정사각형 상자의 한 변(논리 화소) |
| `가로`, `세로` | 정사각형이 아닌 상자. 그림은 `preserveAspectRatio`대로 맞춥니다 |
| `색` | `currentColor`의 색. 없으면 테마에 따라 어두운 색이나 밝은 색 |
| `단색` | `참`이면 그림 전체를 `색` 하나로 칠합니다 |
| `회전각도` | 도, 시계 방향. 다시 표본화하지 않아 선명합니다 |

`svg`를 뺀 나머지는 생략할 수 있습니다. 큰 그림은 `SVG상자그리기`로 한 번만 읽어 두고 `SVG그림판`으로 놓으면,
화면이 바뀔 때마다 다시 읽지 않습니다. SVG 파일을 실행 파일에 넣는 방법은 `Sources/SvgEngineDemo/icons.hmje`에 있습니다.

0.1에서 올릴 때: 이제 SVG에 적힌 색을 그대로 씁니다. 예전처럼 한 색으로 칠하려면 `단색은 참`을 더하세요. 선의 끝과
이음도 SVG에 적힌 대로입니다.

## 지원 범위

| | |
| --- | --- |
| 요소 | `svg`, `g`, `a`, `defs`, `symbol`, `use`, `path`, `circle`, `ellipse`, `line`, `polyline`, `polygon`, `rect`, `text`, `tspan`, `linearGradient`, `radialGradient`, `clipPath`, `style` |
| 경로 | `M L H V C S Q T A Z`, 절대·상대 |
| 변환 | `transform`(`matrix translate scale rotate skewX skewY`), `viewBox`, `preserveAspectRatio`, `<g>`의 속성 물려받기 |
| 색 | 색 이름 148개, `#rgb` `#rgba` `#rrggbb` `#rrggbbaa`, `rgb()` `rgba()` `hsl()` `hsla()`, `currentColor`, `opacity` `fill-opacity` `stroke-opacity` |
| 그라데이션 | 선형, 방사형(초점 포함), `gradientUnits`, `gradientTransform`, `spreadMethod`, `href` |
| 채움 | `nonzero`, `evenodd`, `clip-path`(`clip-rule`) |
| 선 | 끝(`butt round square`), 이음(`miter round bevel`), 점선(`stroke-dasharray`, `stroke-dashoffset`, `pathLength`), `vector-effect="non-scaling-stroke"` |
| 글자 | HMJE에 들어 있는 글꼴(Pretendard, Montserrat, SUITE, D2Coding)의 굵기들, 커닝, `x y dx dy`, `text-anchor`, `letter-spacing`, `dominant-baseline`. 다른 글꼴 이름은 이 가운데 하나로 바꿉니다 |
| CSS | `<style>`과 `style="…"`: 태그, `.클래스`, `#id`, `*`, 자손, 자식(`>`), 우선순위, `!important` |
| 미지원 | `mask`, `filter`, `pattern`, `marker`, `image`, `foreignObject`, `textPath`, 애니메이션, 기울임꼴, 이모지, 아랍 글자 잇기, `@media`, `:hover` `[a=b]` `+` `~` 선택자, `symbol`의 영역 자르기 |

모르는 것은 건너뛰고 나머지를 그립니다. 망가진 SVG도 앱을 멈추지 않습니다.

## 원리

1. SVG 글을 마디 나무로 읽고, 요소마다 모양(속성, CSS, 물려받은 값)을 정해 다각형으로 바꿉니다. 곡선과 호는 짧은
   선분으로 펴고, 선은 끝과 이음까지 다각형으로 만듭니다.
2. 창의 배율(예: 125%)로 점을 장치 화소에 옮기고, 그 격자에서 직접 래스터화합니다. 화소 한 줄을 표본 줄 16개로 훑고,
   가로는 정확한 넓이로 셉니다. `opacity`와 `clip-path`는 층을 따로 칠해 합칩니다.
3. 결과를 장치 화소와 같은 크기의 이미지로 놓습니다. 다시 늘리지 않으므로 선명합니다.

30화소 아이콘 하나를 읽고 그리는 데 약 0.2밀리초, 480×320 그림을 그리는 데 10~30밀리초가 걸렸습니다(개발 PC에서 잰 값).

위는 beta 3의 `도형`, 아래는 이 엔진입니다(125% 화면을 3배로 확대).

![도형과 비교](docs/shape-vs-engine.png)

## 빌드

Windows 11 x64, HMJE 1.0.0-beta.3, LLVM 22에서 빌드하고 실행했습니다. macOS에서는 아직 시험하지 않았습니다.

```powershell
.\build-windows.ps1
```

`dist`에 데모와 함께 명령줄 도구 `SvgToPng`가 생깁니다: `SvgToPng in.svg out.png 480 320`.

## 시험

[Bun](https://bun.sh)과 Chrome이 필요합니다.

```powershell
bun tests/compare.ts   # tests/svg의 그림을 Chrome과 화소 단위로 견줍니다 (dist/compare/report.html)
bun tests/broken.ts    # 망가진 SVG와 끝없이 도는 SVG로 엔진을 시험합니다
```

## 라이선스

[MIT](LICENSE). 아이콘 33개와 그림도 새로 그린 것으로, 같은 라이선스입니다.
데모를 빌드하면 들어가는 HMJE 런타임은 HMJE의 LICENSE-RUNTIME을 따릅니다. Built with HMJE.

코드와 문서는 AI(Claude)의 도움을 받아 만들었습니다.

---

## English

A small engine, written entirely in HMJE (훈민정음), that draws SVG icons and pictures in HMJE apps.

This is an unofficial personal project, not affiliated with Semtle Inc. It contains no code from the compiler, the
standard library or the IDE.

**Usage.** Add the `Sources/SvgEngine` folder and its module to your `Project.hmjep` (see the one here), then use
`SVG화면` as shown above. Only `svg` is required.

| Property | |
| --- | --- |
| `크기` | side of a square box, in logical pixels |
| `가로`, `세로` | width and height of any other box; the drawing fits by `preserveAspectRatio` |
| `색` | the colour of `currentColor`; by default dark or light, following the theme |
| `단색` | when `참` (true), paints the whole drawing in `색` |
| `회전각도` | degrees, clockwise; nothing is resampled, so it stays sharp |

For a large drawing, parse it once with `SVG상자그리기` and place it with `SVG그림판`: the view then does not read it
again on every state change. `Sources/SvgEngineDemo/icons.hmje` shows how to embed SVG files in the executable.

**Upgrading from 0.1.** The colours written in the SVG are now used. For the old single-colour behaviour add `단색은 참`.
Caps and joins also follow the SVG now.

**Supported**

| | |
| --- | --- |
| Elements | `svg`, `g`, `a`, `defs`, `symbol`, `use`, `path`, `circle`, `ellipse`, `line`, `polyline`, `polygon`, `rect`, `text`, `tspan`, `linearGradient`, `radialGradient`, `clipPath`, `style` |
| Paths | every command, absolute and relative |
| Coordinates | `transform` (all six functions), `viewBox`, `preserveAspectRatio`, inheritance through `<g>` |
| Colours | 148 names, 3/4/6/8-digit hex, `rgb()`, `hsl()`, `currentColor`, the three opacities |
| Gradients | linear and radial (with focus), units, transform, spread, `href` |
| Fill | `nonzero`, `evenodd`, `clip-path` |
| Strokes | caps, joins, miter limit, dashes (with offset and `pathLength`), `non-scaling-stroke` |
| Text | the fonts bundled with HMJE (Pretendard, Montserrat, SUITE, D2Coding) in their weights, kerning, `x y dx dy`, `text-anchor`, `letter-spacing`, `dominant-baseline`; other family names fall back to one of these |
| CSS | `<style>` and `style="…"`: type, class, id, `*`, descendant and child selectors, specificity, `!important` |

**Not supported.** `mask`, `filter`, `pattern`, `marker`, `image`, `foreignObject`, `textPath`, animation, italics, emoji,
Arabic shaping, `@media`, the `:hover`, `[a=b]`, `+` and `~` selectors, and clipping to the `symbol` box. Whatever is
unknown is skipped and the rest is drawn; a broken SVG does not stop the app.

**How it works.** The text becomes a node tree; each element gets its style and turns into polygons, strokes included.
Points move to device pixels at the window's scale and are rasterized directly on that grid, so nothing is stretched
afterwards. On the development PC, reading and drawing a 30 px icon took about 0.2 ms and drawing a 480×320 picture 10 to
30 ms.

**Tests.** `build-windows.ps1` also builds `SvgToPng`, a command-line converter. With it, `bun tests/compare.ts` compares
the drawings in `tests/svg` with Chrome pixel by pixel, and `bun tests/broken.ts` feeds the engine broken and
self-referencing SVGs.

**Tested** on Windows 11 x64 with HMJE 1.0.0-beta.3 and LLVM 22. Not yet tested on macOS.

**License.** [MIT](LICENSE), including the 33 icons and the drawings, which were made from scratch. The HMJE runtime inside
a built demo is under HMJE's LICENSE-RUNTIME. The code and documentation were made with the help of AI (Claude).

---

## Português

Um pequeno motor, escrito inteiro em HMJE (훈민정음), que desenha ícones e figuras SVG em aplicativos feitos com a HMJE.

É um projeto pessoal e não oficial, sem vínculo com a Semtle Inc., e não traz código do compilador, da biblioteca padrão nem da IDE.

- **Como usar:** copie `Sources/SvgEngine` para o seu projeto, some o módulo ao `Project.hmjep` e use `SVG화면`, como no exemplo
  do alto. Só o `svg` é obrigatório. `크기` é o lado da caixa quadrada; `가로` e `세로`, a largura e a altura de outra caixa;
  `색`, a cor do `currentColor`; `단색은 참` pinta tudo nessa cor; `회전각도` é o giro em graus.
- **Para quem vem da 0.1:** as cores, as pontas e as junções escritas no SVG agora valem. Para pintar tudo de uma cor, como
  antes, some `단색은 참`.
- **O que lê:** as formas e todos os comandos de caminho, `transform`, herança do `<g>`, `use` e `symbol`, cores (nomes,
  hexadecimal, `rgb`, `hsl`), opacidade, gradiente linear e radial, `evenodd`, `clip-path`, pontas, junções e tracejado, texto
  com as fontes que vêm na HMJE, e CSS (`<style>` e `style`) com seletor de elemento, classe, id, descendente e filho.
- **O que não lê:** `mask`, `filter`, `pattern`, `marker`, `image`, `foreignObject`, `textPath`, animação, itálico, emoji, ligação
  das letras árabes, `@media`, os seletores `:hover`, `[a=b]`, `+` e `~`, e o recorte na caixa do `symbol`. O que ele não conhece,
  pula; um SVG quebrado não derruba o aplicativo.
- **Testes:** `bun tests/compare.ts` compara os desenhos com o Chrome, pixel a pixel; `bun tests/broken.ts` dá ao motor SVGs
  quebrados ou que se repetem sem fim. Os dois usam o `SvgToPng`, que o `build-windows.ps1` também compila.
- **Testado** no Windows 11 x64, com a HMJE 1.0.0-beta.3 e o LLVM 22. No macOS, ainda não.
- **Licença:** [MIT](LICENSE), inclusive os 33 ícones e as figuras, desenhados do zero. Código e textos feitos com a ajuda de IA (Claude).
