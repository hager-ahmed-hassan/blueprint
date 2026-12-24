/** Port of api/Blueprint.Api/Generation/RestNaming.cs */

export function toKebab(value: string): string {
  let builder = '';
  for (let index = 0; index < value.length; index++) {
    const current = value[index];
    if (current >= 'A' && current <= 'Z' && index > 0 && value[index - 1] !== '-') {
      builder += '-';
    }

    builder += current.toLowerCase();
  }

  return builder;
}

export function pluralize(kebab: string): string {
  if (kebab.endsWith('y') && kebab.length > 1 && !'aeiou'.includes(kebab[kebab.length - 2])) {
    return kebab.slice(0, -1) + 'ies';
  }

  if (kebab.endsWith('s') || kebab.endsWith('x') || kebab.endsWith('ch') || kebab.endsWith('sh')) {
    return kebab + 'es';
  }

  return kebab + 's';
}

export function pluralizePascal(name: string): string {
  if (name.endsWith('y') && name.length > 1 && !'aeiouAEIOU'.includes(name[name.length - 2])) {
    return name.slice(0, -1) + 'ies';
  }

  if (name.endsWith('s') || name.endsWith('x') || name.endsWith('ch') || name.endsWith('sh')) {
    return name + 'es';
  }

  return name + 's';
}

/** OrderItem => order-items */
export function resource(entityName: string): string {
  return pluralize(toKebab(entityName));
}

export function table(entityName: string): string {
  return pluralizePascal(entityName);
}

/** اسم نضيف يصلح كـ node id في Mermaid. */
export function identifier(value: string): string {
  return value.replace(/[^A-Za-z0-9_]/g, '_').replace(/^_+/, '').replace(/_+$/, '');
}
