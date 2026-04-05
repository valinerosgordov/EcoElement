using EcoElement.Application.Common;
using EcoElement.Application.DTOs;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;
using EcoElement.Domain.Interfaces;

namespace EcoElement.Application.Services;

public sealed class OrderService(
    IOrderRepository orderRepository,
    IProductRepository productRepository,
    IUserRepository userRepository)
{
    public async Task<Result<OrderDto>> CreateAsync(int userId, CreateOrderDto dto, CancellationToken ct = default)
    {
        if (dto.Items.Count == 0)
            return Result<OrderDto>.Failure("Корзина пуста");

        var order = new Order
        {
            UserId = userId,
            ShippingAddress = dto.ShippingAddress,
            Phone = dto.Phone,
            Comment = dto.Comment,
        };

        decimal total = 0;

        foreach (var item in dto.Items)
        {
            var products = await productRepository.GetAllAsync(ct: ct);
            var product = products.FirstOrDefault(p => p.Id == item.ProductId);

            if (product is null)
                return Result<OrderDto>.Failure($"Продукт с ID {item.ProductId} не найден");

            if (!product.IsAvailable)
                return Result<OrderDto>.Failure($"Продукт «{product.Name}» недоступен");

            var unitPrice = product.Price ?? 0;
            total += unitPrice * item.Quantity;

            order.Items.Add(new OrderItem
            {
                ProductId = item.ProductId,
                Quantity = item.Quantity,
                UnitPrice = unitPrice,
            });
        }

        order.TotalAmount = total;

        var created = await orderRepository.AddAsync(order, ct);
        return Result<OrderDto>.Success(await MapToDto(created, ct));
    }

    public async Task<Result<List<OrderDto>>> GetByUserAsync(int userId, CancellationToken ct = default)
    {
        var orders = await orderRepository.GetByUserIdAsync(userId, ct);
        var dtos = new List<OrderDto>(orders.Count);

        foreach (var order in orders)
            dtos.Add(await MapToDto(order, ct));

        return Result<List<OrderDto>>.Success(dtos);
    }

    public async Task<Result<List<AdminOrderDto>>> GetAllAsync(OrderStatus? status = null, CancellationToken ct = default)
    {
        var orders = await orderRepository.GetAllAsync(status, ct);
        var dtos = new List<AdminOrderDto>(orders.Count);

        foreach (var order in orders)
            dtos.Add(await MapToAdminDto(order, ct));

        return Result<List<AdminOrderDto>>.Success(dtos);
    }

    public async Task<Result<AdminOrderDto>> UpdateStatusAsync(int orderId, OrderStatus status, CancellationToken ct = default)
    {
        var order = await orderRepository.GetByIdAsync(orderId, ct);
        if (order is null)
            return Result<AdminOrderDto>.Failure("Заказ не найден");

        order.Status = status;
        order.UpdatedAt = DateTime.UtcNow;
        await orderRepository.UpdateAsync(order, ct);

        return Result<AdminOrderDto>.Success(await MapToAdminDto(order, ct));
    }

    public async Task<Result<DashboardDto>> GetDashboardAsync(CancellationToken ct = default)
    {
        var totalOrders = await orderRepository.GetCountAsync(ct: ct);
        var pendingOrders = await orderRepository.GetCountAsync(OrderStatus.Pending, ct);
        var totalRevenue = await orderRepository.GetTotalRevenueAsync(ct);
        var products = await productRepository.GetAllAsync(ct: ct);
        var users = await userRepository.GetAllAsync(ct);
        var recentOrders = await orderRepository.GetAllAsync(ct: ct);

        var recentDtos = new List<AdminOrderDto>();
        foreach (var order in recentOrders.Take(10))
            recentDtos.Add(await MapToAdminDto(order, ct));

        return Result<DashboardDto>.Success(new DashboardDto
        {
            TotalOrders = totalOrders,
            PendingOrders = pendingOrders,
            TotalRevenue = totalRevenue,
            TotalProducts = products.Count,
            TotalUsers = users.Count,
            RecentOrders = recentDtos,
        });
    }

    private async Task<OrderDto> MapToDto(Order order, CancellationToken ct)
    {
        var items = new List<OrderItemDto>();
        foreach (var item in order.Items)
        {
            var products = await productRepository.GetAllAsync(ct: ct);
            var product = products.FirstOrDefault(p => p.Id == item.ProductId);
            items.Add(new OrderItemDto
            {
                ProductId = item.ProductId,
                ProductName = product?.Name ?? "Удалённый продукт",
                ProductSlug = product?.Slug,
                ProductImage = product?.ImageUrls.FirstOrDefault(),
                Quantity = item.Quantity,
                UnitPrice = item.UnitPrice,
            });
        }

        return new OrderDto
        {
            Id = order.Id,
            Status = order.Status.ToString(),
            TotalAmount = order.TotalAmount,
            ShippingAddress = order.ShippingAddress,
            Phone = order.Phone,
            Comment = order.Comment,
            CreatedAt = order.CreatedAt,
            Items = items,
        };
    }

    private async Task<AdminOrderDto> MapToAdminDto(Order order, CancellationToken ct)
    {
        var dto = await MapToDto(order, ct);
        var user = await userRepository.GetByIdAsync(order.UserId, ct);

        return new AdminOrderDto
        {
            Id = dto.Id,
            Status = dto.Status,
            TotalAmount = dto.TotalAmount,
            ShippingAddress = dto.ShippingAddress,
            Phone = dto.Phone,
            Comment = dto.Comment,
            CreatedAt = dto.CreatedAt,
            CustomerName = user is not null ? $"{user.FirstName} {user.LastName}".Trim() : "Неизвестный",
            CustomerEmail = user?.Email ?? "",
            Items = dto.Items,
        };
    }
}
