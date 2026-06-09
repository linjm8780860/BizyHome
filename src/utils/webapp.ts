export function hasDefaultFieldValue(fieldValue: any) {
  return !(
    fieldValue === null ||
    fieldValue === undefined ||
    fieldValue === '' ||
    (typeof fieldValue === 'string' && fieldValue.trim() === '')
  );
}

export function normalizeInputNodes(inputNodes?: any[]) {
  return inputNodes
    ? inputNodes.map((item: any) => ({
        ...item,
        field_options: item.field_options || [],
        __hasDefaultFieldValue: hasDefaultFieldValue(item.field_value),
      }))
    : [];
}
