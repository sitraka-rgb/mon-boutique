import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      // Empêche l'indexation des zones sensibles par les moteurs de recherche
      disallow: ["/admin", "/admin/", "/api/"],
      allow: "/",
    },
  };
}
