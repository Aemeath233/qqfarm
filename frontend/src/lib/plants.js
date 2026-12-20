export function sortPlants(plants = [], sortBy = "default", priorityIds = []) {
  const list = [...plants];
  const rankOf = (plant) => {
    const idx = priorityIds.indexOf(plant.seed_id);
    return idx === -1 ? Number.MAX_SAFE_INTEGER : idx;
  };
  switch (sortBy) {
    case "grow_asc":
      return list.sort((a, b) => {
        const ga = a.base_grow_seconds > 0 ? a.base_grow_seconds : Number.MAX_SAFE_INTEGER;
        const gb = b.base_grow_seconds > 0 ? b.base_grow_seconds : Number.MAX_SAFE_INTEGER;
        return ga - gb || (a.required_level || 0) - (b.required_level || 0);
      });
    case "price_asc":
      return list.sort((a, b) => {
        const pa = a.price > 0 ? a.price : Number.MAX_SAFE_INTEGER;
        const pb = b.price > 0 ? b.price : Number.MAX_SAFE_INTEGER;
        return pa - pb || (a.required_level || 0) - (b.required_level || 0);
      });
    case "price_desc":
      return list.sort(
        (a, b) => (b.price || 0) - (a.price || 0) || (a.required_level || 0) - (b.required_level || 0),
      );
    case "level_asc":
      return list.sort(
        (a, b) => (a.required_level || 0) - (b.required_level || 0) || (a.price || 0) - (b.price || 0),
      );
    case "stock_desc":
      return list.sort(
        (a, b) => (b.inventory || 0) - (a.inventory || 0) || (a.required_level || 0) - (b.required_level || 0),
      );
    case "selected_first":
      return list.sort((a, b) => rankOf(a) - rankOf(b));
    default:
      return list;
  }
}
