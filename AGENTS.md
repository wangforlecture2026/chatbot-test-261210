# 프로젝트 작업 규칙

이 프로젝트는 Vanilla JavaScript와 Vite를 사용합니다. 코드 작업을 시작하기 전에 이 문서를 확인하세요.

1. HTML, CSS, JavaScript 코드는 각각 별도 파일에 작성합니다.
2. `index.html`과 `vite.config.js`를 비롯한 설정 파일은 프로젝트 루트에 둡니다. 애플리케이션 CSS와 JavaScript 파일은 `src`에 둡니다.
3. HTML에서 JavaScript 진입 파일을 `type="module"`로 연결합니다. CSS는 JavaScript 진입 파일에서 `import`하여 Vite 빌드에 포함합니다.
4. 외부 JavaScript 라이브러리는 `npm install`로 설치한 뒤 `import`하여 사용합니다. CDN으로 로드하지 않습니다.
5. 기존 파일과 설정을 먼저 확인하고 필요한 부분만 수정합니다.

## 빌드 및 Netlify 배포

Vite는 기본값을 사용해 루트의 `index.html`을 빌드하고 `dist`에 결과를 출력합니다. GitHub 저장소를 Netlify에 연결할 때 아래 값을 사용합니다.

| Netlify 설정 | 값 |
| --- | --- |
| Build command | `npm run build` |
| Publish directory | `dist` |
