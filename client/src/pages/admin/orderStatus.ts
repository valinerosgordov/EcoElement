export async function changeOrderStatus<T>(
  update: () => Promise<unknown>,
  reload: () => Promise<T>,
): Promise<{ orders: T; error: null } | { orders: null; error: string }> {
  try {
    await update();
  } catch (error) {
    return {
      orders: null,
      error: error instanceof Error ? error.message : 'Не удалось изменить статус заказа',
    };
  }

  try {
    return { orders: await reload(), error: null };
  } catch {
    return {
      orders: null,
      error: 'Статус сохранён, но список заказов не обновился. Нажмите «Показать», чтобы загрузить его снова.',
    };
  }
}
