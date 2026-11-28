import { createGlobalStyle } from 'styled-components'
export const GlobalStyle = createGlobalStyle`
  *, *::before, *::after { box-sizing: border-box; }
  html { scroll-behavior: smooth; }
  body { margin: 0; background: ${({ theme }) => theme.colors.paper}; color: ${({ theme }) => theme.colors.ink}; font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; -webkit-font-smoothing: antialiased; }
  button, input, select, textarea { font: inherit; } button { cursor: pointer; } a { color: inherit; text-decoration: none; }
  :focus-visible { outline: 3px solid #c7a77b; outline-offset: 3px; }
  ::selection { background: #ead8bd; color: #24221f; }
`;
