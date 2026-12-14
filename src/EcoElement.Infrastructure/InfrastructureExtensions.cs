using EcoElement.Application.Common;
using EcoElement.Application.Services;
using EcoElement.Domain.Interfaces;
using EcoElement.Infrastructure.Auth;
using EcoElement.Infrastructure.Delivery;
using EcoElement.Infrastructure.Email;
using EcoElement.Infrastructure.Parsing;
using EcoElement.Infrastructure.Payments;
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
            options.UseSqlite(connectionString).AddInterceptors(new SqlitePragmaInterceptor()));

        services.AddScoped<IProductRepository, ProductRepository>();
        services.AddScoped<IReviewRepository, ReviewRepository>();
        services.AddScoped<IInquiryRepository, InquiryRepository>();
        services.AddScoped<IContentRepository, ContentRepository>();
        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<IOrderRepository, OrderRepository>();
        services.AddScoped<IPaymentRepository, PaymentRepository>();
        services.AddScoped<ISiteTextRepository, SiteTextRepository>();
        services.AddScoped<IBonusRepository, BonusRepository>();
        services.AddScoped<IBlogArticleRepository, BlogArticleRepository>();
        services.AddScoped<IAudienceRepository, AudienceRepository>();
        services.AddScoped<IInformationSourceRepository, InformationSourceRepository>();
        services.AddScoped<IPromoCodeRepository, PromoCodeRepository>();
        services.AddScoped<IUnitOfWork, UnitOfWork>();

        services.AddScoped<ProductService>();
        services.AddScoped<ReviewService>();
        services.AddScoped<InquiryService>();
        services.AddScoped<ContentService>();
        services.AddScoped<AuthService>();
        services.AddScoped<OrderService>();
        services.AddScoped<PaymentService>();
        services.AddScoped<OrderPaymentAccess>();
        services.AddScoped<SiteTextService>();
        services.AddScoped<BonusService>();
        services.AddScoped<BlogArticleService>();
        services.AddScoped<AudienceService>();
        services.AddScoped<InformationSourceService>();
        services.AddScoped<PromoCodeService>();
        services.AddSingleton<JwtTokenService>();

        // Cap every external HTTP call so one slow provider can't tie up a Kestrel thread
        // (default HttpClient.Timeout is 100s). Delivery endpoints apply their own budget too.
        static void ShortTimeout(HttpClient c) => c.Timeout = TimeSpan.FromSeconds(8);
        services.AddHttpClient<CdekService>(ShortTimeout);
        services.AddScoped<ICdekCheckout>(sp => sp.GetRequiredService<CdekService>());
        services.AddScoped<ICdekShipmentGateway>(sp => sp.GetRequiredService<CdekService>());
        services.AddScoped<CdekShipmentDispatcher>();
        services.AddHostedService<CdekShipmentWorker>();
        services.AddOptions<SmtpOptions>().BindConfiguration(SmtpOptions.SectionName);
        services.AddScoped<EmailSettingsService>();
        services.AddScoped<IOrderEmailSender, SmtpOrderEmailSender>();
        services.AddScoped<IPasswordResetEmailSender, PasswordResetEmailSender>();
        services.AddScoped<OrderEmailDispatcher>();
        services.AddHostedService<OrderEmailWorker>();
        services.AddHttpClient<BoxberryService>(ShortTimeout);
        services.AddHttpClient<YandexDeliveryService>(ShortTimeout);
        services.AddScoped<IYandexCheckout>(sp => sp.GetRequiredService<YandexDeliveryService>());
        services.AddScoped<YandexShipmentDispatcher>();
        services.AddHostedService<YandexShipmentWorker>();
        // Online payments: the gateway stays unauthenticated-safe — PaymentService checks
        // IsEnabled and refuses with a clear message when YooKassa is not configured.
        services.AddOptions<YooKassaOptions>().BindConfiguration(YooKassaOptions.SectionName);
        services.AddHttpClient<YooKassaGateway>(ShortTimeout);
        services.AddScoped<IPaymentGateway>(sp => sp.GetRequiredService<YooKassaGateway>());
        services.AddScoped<DalliService>();
        // Blog import fetches attacker-influenced (admin-supplied) URLs — bound time + body
        // size and disable auto-redirect so a redirect can't bypass the SSRF host check.
        services.AddHttpClient<BlogArticleParser>(c =>
        {
            c.Timeout = TimeSpan.FromSeconds(10);
            c.MaxResponseContentBufferSize = 5 * 1024 * 1024;
        }).ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false });

        return services;
    }
}
