/** The same product sections are edited in admin and displayed on the product page. */
export const productDetailSections = [
  { titleKey: 'actionTitle', contentKey: 'actionDescription', defaultTitle: 'Действие' },
  { titleKey: 'indicationsTitle', contentKey: 'indications', defaultTitle: 'Показания' },
  { titleKey: 'ingredientsTitle', contentKey: 'ingredients', defaultTitle: 'Состав' },
  { titleKey: 'usageTitle', contentKey: 'usageInstructions', defaultTitle: 'Инструкция' },
] as const;
