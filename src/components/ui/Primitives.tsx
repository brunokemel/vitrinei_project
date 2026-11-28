import styled from 'styled-components'
export const Button = styled.button<{ $variant?: 'dark' | 'outline' | 'text' }>`
  border: 1px solid ${({ $variant }) => $variant === 'outline' ? '#dedad3' : 'transparent'}; border-radius: 999px; padding: 13px 21px; display: inline-flex; align-items: center; justify-content: center; gap: 9px; font-size: 14px; font-weight: 600; transition: .18s ease; background: ${({ $variant }) => $variant === 'dark' ? '#24221f' : $variant === 'outline' ? 'transparent' : '#fff'}; color: ${({ $variant }) => $variant === 'dark' ? '#fff' : '#24221f'};
  &:hover { transform: translateY(-1px); background: ${({ $variant }) => $variant === 'dark' ? '#3b3833' : '#f1efeb'}; } &:disabled { opacity: .5; cursor: not-allowed; transform: none; }
`
export const Input = styled.input`width: 100%; border: 1px solid #e5e1db; border-radius: 12px; padding: 13px 15px; background: #fff; color: #24221f; outline: none; &:focus { border-color: #9a815f; box-shadow: 0 0 0 3px #c7a77b22; }`
export const FieldLabel = styled.label`display: grid; gap: 8px; font-size: 13px; font-weight: 600; color: #48443f;`
export const Eyebrow = styled.span`font-size: 11px; letter-spacing: .15em; text-transform: uppercase; font-weight: 700; color: #8b765b;`
