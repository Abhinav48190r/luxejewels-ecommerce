export const generateSlug = (text) => {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

/**
 * A slug for the text that no other row of the model uses (row currentId may keep its own).
 * @param {string} text
 * @param {{ findUnique(args: { where: { slug: string } }): Promise<{ id: string } | null> }} model
 * @param {string | null} [currentId]
 */
export const generateUniqueSlug = async (text, model, currentId = null) => {
  const baseSlug = generateSlug(text);
  let slug = baseSlug;
  let counter = 1;

  while (true) {
    const existing = await model.findUnique({
      where: { slug },
    });

    if (!existing || (currentId && existing.id === currentId)) {
      return slug;
    }

    slug = `${baseSlug}-${counter}`;
    counter++;
  }
};
