// Régions et villes principales de Madagascar
export const MADAGASCAR: Record<string, string[]> = {
  Analamanga: [
    "Antananarivo",
    "Ambohidratrimo",
    "Anjozorobe",
    "Andramasina",
    "Manjakandriana",
  ],
  Vakinankaratra: ["Antsirabe", "Betafo", "Ambatolampy", "Faratsiho"],
  Itasy: ["Miarinarivo", "Soavinandriana", "Arivonimamo"],
  Bongolava: ["Tsiroanomandidy", "Fenoarivobe"],
  "Haute Matsiatra": ["Fianarantsoa", "Ambalavao", "Ambohimahasoa"],
  Amoron_i_Mania: ["Ambositra", "Fandriana", "Manandriana"],
  Vatovavy: ["Mananjary", "Nosy Varika", "Ifanadiana"],
  Fitovinany: ["Manakara", "Vohipeno"],
  "Atsimo-Atsinanana": ["Farafangana", "Vangaindrano", "Vondrozo"],
  Ihorombe: ["Ihosy", "Iakora"],
  Atsinanana: ["Toamasina", "Brickaville", "Vatomandry", "Mahanoro"],
  Analanjirofo: ["Fenoarivo Atsinanana", "Sainte-Marie", "Soanierana Ivongo"],
  Alaotra_Mangoro: ["Ambatondrazaka", "Moramanga", "Amparafaravola"],
  Boeny: ["Mahajanga", "Marovoay", "Mitsinjo"],
  Sofia: ["Antsohihy", "Bealanana", "Analalava", "Mandritsara"],
  Betsiboka: ["Maevatanana", "Tsaratanana"],
  Melaky: ["Maintirano", "Besalampy"],
  "Atsimo-Andrefana": ["Toliara", "Morombe", "Betioky", "Ampanihy"],
  Androy: ["Ambovombe", "Tsihombe", "Beloha"],
  Anosy: ["Tolagnaro (Fort-Dauphin)", "Amboasary", "Betroka"],
  Menabe: ["Morondava", "Miandrivazo", "Belo sur Tsiribihina"],
  Diana: ["Antsiranana (Diego-Suarez)", "Ambanja", "Nosy Be", "Ambilobe"],
  Sava: ["Sambava", "Antalaha", "Vohémar", "Andapa"],
};

export const REGIONS = Object.keys(MADAGASCAR);

export function formatRegion(r: string) {
  return r.replace(/_/g, " ");
}
