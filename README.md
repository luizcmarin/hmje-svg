# hmje-svg

훈민정음(HMJE)으로 만든 앱에서 SVG 아이콘을 그리는 작은 엔진입니다. 전부 HMJE로 썼습니다.

**한국어** · [English](#english) · [Português](#português)

![데모](docs/gallery.png)

개인이 만든 비공식 프로젝트이며 Semtle Inc.와 관계가 없습니다. 컴파일러, 표준 라이브러리, IDE의 코드는 들어 있지 않습니다.

## 쓰는 법

`Sources/SvgEngine` 폴더를 프로젝트에 넣고, `Project.hmjep`에 모듈을 더합니다(이 저장소의 `Project.hmjep` 참고).

```hmje
SvgEngine를 가져온다.

SVG화면의
    svg는 "<svg viewBox='0 0 24 24'><circle cx='12' cy='12' r='8'/></svg>"이고,
    크기는 24이고,
    색은 색상HEX("#C2255C")이고,
    회전각도는 45.0이다.
```

`색`과 `회전각도`는 생략할 수 있습니다. 색이 없으면 테마에 따라 어두운 색이나 밝은 색을 씁니다.
SVG 파일을 실행 파일에 넣는 방법은 `Sources/SvgEngineDemo/icons.hmje`에 있습니다.

## 지원 범위

| | |
| --- | --- |
| 요소 | `svg`(viewBox, width, height, fill, stroke, stroke-width), `path`, `circle`, `ellipse`, `line`, `polyline`, `polygon`, `rect`(rx, ry) |
| 경로 | `M L H V C S Q T A Z`, 절대·상대 |
| 색 | 그림 하나에 한 색. SVG 안의 색 이름은 읽지 않습니다 |
| 선 | 언제나 둥근 끝과 둥근 이음 |
| 채움 | nonzero 규칙만 |
| 미지원 | `transform`, `<g>` 속성 상속, 그라데이션, `<text>`, CSS, 점선, `fill-rule="evenodd"`, 여러 색 |

아이콘에는 충분하지만, 일반 SVG 뷰어는 아닙니다.

## 원리

1. SVG 글을 읽어 곡선과 호를 짧은 선분으로 폅니다.
2. 창의 배율(예: 125%)로 점을 장치 화소에 옮기고, 그 격자에서 직접 래스터화합니다.
   채움은 화소 한 줄을 16줄로 훑고, 선은 가장 가까운 선분까지의 거리로 덮임을 셉니다.
3. 결과를 장치 화소와 같은 크기의 이미지로 놓습니다. 다시 늘리지 않으므로 선명합니다.

위는 beta 3의 `도형`, 아래는 이 엔진입니다(125% 화면을 3배로 확대).

![도형과 비교](docs/shape-vs-engine.png)

## 빌드

Windows 11 x64, HMJE 1.0.0-beta.3, LLVM 22에서 빌드하고 실행했습니다. macOS에서는 아직 시험하지 않았습니다.

```powershell
.\build-windows.ps1
```

## 라이선스

[MIT](LICENSE). 아이콘 33개도 새로 그린 것으로, 같은 라이선스입니다.
데모를 빌드하면 들어가는 HMJE 런타임은 HMJE의 LICENSE-RUNTIME을 따릅니다. Built with HMJE.

코드와 문서는 AI(Claude)의 도움을 받아 만들었습니다.

---

## English

A small engine, written entirely in HMJE (훈민정음), that draws SVG icons in HMJE apps.

This is an unofficial personal project, not affiliated with Semtle Inc. It contains no code from the compiler, the
standard library or the IDE.

**Usage.** Add the `Sources/SvgEngine` folder and its module to your `Project.hmjep` (see the one here), then use
`SVG화면` as shown above. `색` (colour) and `회전각도` (degrees) are optional. `Sources/SvgEngineDemo/icons.hmje`
shows how to embed SVG files in the executable.

**Supported.** `svg`, `path`, `circle`, `ellipse`, `line`, `polyline`, `polygon` and `rect`; every path command, absolute and relative.
One colour per drawing, round caps and joins, nonzero fill.

**Not supported.** `transform`, `<g>` inheritance, gradients, `<text>`, CSS, dashes, `fill-rule="evenodd"`, multiple
colours. It is enough for icons; it is not a general SVG viewer.

**How it works.** Curves become short segments, points move to device pixels at the window's scale, and the drawing is
rasterized directly on that grid, so nothing is stretched afterwards.

**Tested** on Windows 11 x64 with HMJE 1.0.0-beta.3 and LLVM 22. Not yet tested on macOS.

**License.** [MIT](LICENSE), including the 33 icons, which were drawn from scratch. The HMJE runtime inside a built
demo is under HMJE's LICENSE-RUNTIME. The code and documentation were made with the help of AI (Claude).

---

## Português

Um pequeno motor, escrito inteiro em HMJE (훈민정음), que desenha ícones SVG em aplicativos feitos com a HMJE.

É um projeto pessoal e não oficial, sem vínculo com a Semtle Inc., e não traz código do compilador, da biblioteca padrão nem da IDE.

- **Como usar:** copie `Sources/SvgEngine` para o seu projeto, some o módulo ao `Project.hmjep` e use `SVG화면`, como no exemplo
  do alto. A cor (`색`) e o giro em graus (`회전각도`) são opcionais.
- **O que lê:** as formas básicas e todos os comandos de caminho, com uma cor por desenho.
- **O que não lê:** `transform`, herança do `<g>`, gradiente, texto, CSS, tracejado, `evenodd` e várias cores.
- **Testado** no Windows 11 x64, com a HMJE 1.0.0-beta.3 e o LLVM 22. No macOS, ainda não.
- **Licença:** [MIT](LICENSE), inclusive os 33 ícones, desenhados do zero. Código e textos feitos com a ajuda de IA (Claude).
