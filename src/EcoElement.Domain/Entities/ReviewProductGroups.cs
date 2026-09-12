namespace EcoElement.Domain.Entities;

public sealed record ReviewProductGroup(string Key, string Name, string[] ProductSlugs);

public static class ReviewProductGroups
{
    public static IReadOnlyList<ReviewProductGroup> All { get; } = [
        new("Enter", "Энтеросорбент", ["sorbent-600", "sorbent-300"]),
        new("Gel", "Гель-бальзам", ["gel-balzam"]),
        new("Antinasmork", "R-Gel «Антинасморк» и «Детский»", []),
        new("Kosmetika", "Косметика", ["krem-dnevnoy", "krem-nochnoy"]),
        new("Angirin", "Ангирин", ["angirin"]),
        new("Chaga", "Чага + Хитозан", ["chaga"]),
        new("Pastila", "Яблочная пастила", ["pastila-klassika", "pastila-malina", "pastila-imbir", "pastila-klubnika", "pastila-smorodina", "pastila-myata", "pastila-lemongrass"])
    ];

    public static string? ForProduct(string slug) => All.FirstOrDefault(g => g.ProductSlugs.Contains(slug))?.Key;
}
