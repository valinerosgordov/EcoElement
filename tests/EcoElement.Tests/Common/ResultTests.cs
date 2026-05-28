using EcoElement.Application.Common;
using FluentAssertions;

namespace EcoElement.Tests.Common;

public sealed class ResultTests
{
    [Fact]
    public void Success_IsSuccess_True()
    {
        var result = Result<int>.Success(42);
        result.IsSuccess.Should().BeTrue();
        result.Value.Should().Be(42);
        result.Error.Should().BeNull();
    }

    [Fact]
    public void Failure_IsSuccess_False()
    {
        var result = Result<int>.Failure("error msg");
        result.IsSuccess.Should().BeFalse();
        result.Error.Should().Be("error msg");
        result.Value.Should().Be(default);
    }

    [Fact]
    public void Match_OnSuccess_CallsOnSuccess()
    {
        var result = Result<int>.Success(10);
        var output = result.Match(v => v * 2, _ => -1);
        output.Should().Be(20);
    }

    [Fact]
    public void Match_OnFailure_CallsOnFailure()
    {
        var result = Result<int>.Failure("boom");
        var output = result.Match(v => v * 2, e => e.Length);
        output.Should().Be(4);
    }
}