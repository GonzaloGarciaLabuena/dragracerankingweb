import { participateApiClient } from "../client/participate/participateApiClient";

export const participateService = {
  async addParticipation(queenId, seasonId, image_url, bracket, merge) {
    const errors = [];

    if (typeof queenId !== "string" || !queenId.trim()) {
      errors.push("Queen ID is required to add a participation");
    }

    if (typeof seasonId !== "string" || !seasonId.trim()) {
      errors.push("Season ID is required to add a participation");
    }

    if (typeof image_url !== "string" || !image_url.trim()) {
      errors.push("Image Url is required to add a participation");
    }

    if (!Number.isInteger(Number(bracket)) || Number(bracket) < 1) {
      errors.push("Bracket is required to add a participation");
    }

    if (typeof merge !== "boolean") {
      errors.push("Merge is required to add a participation");
    }

    if (errors.length > 0) {
      throw new Error("Invalid data", {
        cause: errors,
      });
    }

    return await participateApiClient.create({ queenId, seasonId, image_url, bracket, merge });
  },

  async deleteParticipation(queenId, seasonId) {
    const errors = [];

    if (typeof queenId !== "string" || !queenId.trim()) {
      errors.push("Queen ID is required to delete a participation");
    }

    if (typeof seasonId !== "string" || !seasonId.trim()) {
      errors.push("Season ID is required to delete a participation");
    }

    if (errors.length > 0) {
      throw new Error("Invalid data", {
        cause: errors,
      });
    }

    return await participateApiClient.delete({ queenId, seasonId });
  },

  async updateParticipationImg(queenId, seasonId, imgPath) {
    const errors = [];

    if (typeof queenId !== "string" || !queenId.trim()) {
      errors.push("Queen ID is required to delete a participation");
    }

    if (typeof seasonId !== "string" || !seasonId.trim()) {
      errors.push("Season ID is required to delete a participation");
    }

    if (typeof imgPath !== "string" || !imgPath.trim()) {
      errors.push("Image path is required to update a participation");
    }

    if (errors.length > 0) {
      throw new Error("Invalid data", {
        cause: errors,
      });
    }

    return await participateApiClient.update({ queenId, seasonId, imgPath });
  },

  async updateParticipationBracket(queenId, seasonId, bracket, merge) {
    const errors = [];

    if (typeof queenId !== "string" || !queenId.trim()) {
      errors.push("Queen ID is required to update a participation");
    }

    if (typeof seasonId !== "string" || !seasonId.trim()) {
      errors.push("Season ID is required to update a participation");
    }

    if (bracket === null || !Number.isInteger(Number(bracket))) {
      errors.push("Bracket is required to update a participation");
    }

    if (typeof merge !== "boolean") {
      errors.push("Merge is required to update a participation");
    }

    if (errors.length > 0) {
      throw new Error("Invalid data", {
        cause: errors,
      });
    }
    console.log("participate")
    return await participateApiClient.updateBracket({ queenId, seasonId, bracket, merge });
  },
};
