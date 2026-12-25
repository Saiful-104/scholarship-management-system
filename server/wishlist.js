const addWishlistItemOnce = async ({ item, wishlistCollection }) => {
  try {
    const result = await wishlistCollection.insertOne(item);
    return { result, created: true };
  } catch (error) {
    const duplicateItem =
      error.code === 11000 &&
      error.keyPattern?.userEmail === 1 &&
      error.keyPattern?.scholarshipId === 1;
    if (!duplicateItem) throw error;

    const existingItem = await wishlistCollection.findOne({
      userEmail: item.userEmail,
      scholarshipId: item.scholarshipId,
    });
    if (!existingItem) throw error;

    return { existingItem, created: false };
  }
};

module.exports = { addWishlistItemOnce };
