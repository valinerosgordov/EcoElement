using EcoElement.Application.Common;
using EcoElement.Application.Services;
using EcoElement.Domain.Interfaces;
using EcoElement.Infrastructure.Auth;
using EcoElement.Infrastructure.Delivery;
using EcoElement.Infrastructure.Parsing;
using EcoElement.Infrastructure.Persistence;
using EcoElement.Infrastructure.Repositories;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace EcoElement.Infrastructure;

public static class InfrastructureExtensions
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, string connectionString)
    {
        services.AddDbContext<AppDbContext>(options =>
            options.UseSqlite(connectionString));

        services.AddScoped<IProductRepository, ProductRepository>();
        services.AddScoped<IReviewRepository, ReviewRepository>();
        services.AddScoped<IInquiryRepository, InquiryRepository>();
        services.AddScoped<IContentRepository, ContentRepository>();
        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<IOrderRepository, OrderRepository>();
        services.AddScoped<ISiteTextRepository, SiteTextRepository>();
        services.AddScoped<IBonusRepository, BonusRepository>();
        services.AddScoped<IBlogArticleRepository, BlogArticleRepository>();
        services.AddScoped<IUnitOfWork, UnitOfWork>();

        services.AddScoped<ProductService>();
        services.AddScoped<ReviewService>();
        services.AddScoped<InquiryService>();
        services.AddScoped<ContentService>();
        services.AddScoped<AuthService>();
        services.AddScoped<OrderService>();
        services.AddScoped<SiteTextService>();
        services.AddScoped<BonusService>();
        services.AddScoped<BlogArticleService>();
        services.AddSingleton<JwtTokenService>();
        services.AddHttpClient<CdekService>();
        services.AddHttpClient<BoxberryService>();
        services.AddHttpClient<YandexDeliveryService>();
        services.AddScoped<DalliService>();
        services.AddHttpClient<BlogArticleParser>();

        return services;
    }
}
