export function rememberOrderPaymentToken(orderId: number, token: string | null | undefined): void {
  try {
    if (token) sessionStorage.setItem(`order-payment:${orderId}`, token);
  } catch { /* Storage restrictions must not cause a successfully placed order to be submitted again. */ }
}

export function orderPaymentHeaders(orderId: number, issuedToken?: string | null): Record<string, string> {
  let token = issuedToken;
  try { token ||= sessionStorage.getItem(`order-payment:${orderId}`); } catch { /* Explicit checkout token is still usable. */ }
  return token ? { 'X-Order-Token': token } : {};
}
