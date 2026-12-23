using Microsoft.EntityFrameworkCore;

namespace Blueprint.Api.Data;

public sealed class BlueprintDbContext : DbContext
{
    public BlueprintDbContext(DbContextOptions<BlueprintDbContext> options) : base(options)
    {
    }

    public DbSet<StoredBlueprint> Blueprints => Set<StoredBlueprint>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        var blueprint = modelBuilder.Entity<StoredBlueprint>();
        blueprint.ToTable("Blueprints");
        blueprint.HasKey(item => item.Id);
        blueprint.Property(item => item.Title).HasMaxLength(200).IsRequired();
        blueprint.Property(item => item.ProjectTypeKey).HasMaxLength(60).IsRequired();
        blueprint.Property(item => item.ProjectTypeLabel).HasMaxLength(120).IsRequired();
        blueprint.Property(item => item.ScaleKey).HasMaxLength(30).IsRequired();
        blueprint.Property(item => item.ScaleLabel).HasMaxLength(60).IsRequired();
        blueprint.Property(item => item.ComplexityLabel).HasMaxLength(60).IsRequired();
        blueprint.Property(item => item.Payload).IsRequired();
        blueprint.HasIndex(item => item.CreatedAt);
    }
}
