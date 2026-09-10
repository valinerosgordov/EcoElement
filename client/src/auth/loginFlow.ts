/** Only routes supported by the sign-in flow can be used as return destinations. */
export function getPostLoginPath(state: unknown, role?: string): '/admin' | '/cabinet' {
  const requestedPath = typeof state === 'object' && state !== null && 'from' in state
    ? state.from
    : undefined;

  return requestedPath === '/admin' && role === 'Admin' ? '/admin' : '/cabinet';
}

export function getLoginErrorMessage(status?: number, serverMessage?: string): string {
  if (status === 400 || status === 401)
    return serverMessage || 'Неверный email или пароль';
  if (status === 429)
    return 'Слишком много попыток входа. Подождите минуту и попробуйте снова.';
  if (status !== undefined && status >= 500)
    return 'Сервис входа временно недоступен. Попробуйте ещё раз чуть позже.';
  if (status === 403)
    return 'Доступ к аккаунту ограничен. Обратитесь к администратору.';
  if (!status)
    return 'Не удалось связаться с сервером. Проверьте соединение и попробуйте снова.';
  return 'Не удалось выполнить вход. Попробуйте ещё раз.';
}
