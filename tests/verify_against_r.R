# =============================================================================
# Kamgouz Matematiksel Doğrulama Betiği (R Referans Çıktıları)
# =============================================================================
cat("=== R REFERANS DEGERLER ===\n")

# 1. iris verisi: setosa, versicolor, virginica -> Sepal.Width & Petal.Length
sw <- iris$Sepal.Width
sp <- iris$Species
cat("\n[Shapiro-Wilk]\n")
for (lvl in levels(sp)) {
  s <- shapiro.test(sw[sp == lvl])
  cat(sprintf("SW_%s: W=%.6f p=%.6f\n", lvl, s$statistic, s$p.value))
}

cat("\n[Bartlett]\n")
bt <- bartlett.test(sw ~ sp)
cat(sprintf("Bartlett_SW: K2=%.6f df=%d p=%.6f\n", bt$statistic, bt$parameter, bt$p.value))

cat("\n[Levene median]\n")
lev_med <- function(y, g) {
  z <- ave(y, g, FUN = function(v) abs(v - median(v)))
  s <- summary(aov(z ~ g))[[1]]
  c(F = s[["F value"]][1], df1 = s$Df[1], df2 = s$Df[2], p = s[["Pr(>F)"]][1])
}
lm_sw <- lev_med(sw, sp)
cat(sprintf("LeveneMed_SW: F=%.6f df1=%.0f df2=%.0f p=%.6f\n", lm_sw[1], lm_sw[2], lm_sw[3], lm_sw[4]))

cat("\n[One-Sample t & Wilcoxon]\n")
t1 <- t.test(sw[sp == "setosa"], mu = 3.5)
cat(sprintf("OneSampleT: t=%.6f df=%.0f p=%.6f ci=[%.6f, %.6f]\n", t1$statistic, t1$parameter, t1$p.value, t1$conf.int[1], t1$conf.int[2]))
w1 <- wilcox.test(sw[sp == "setosa"], mu = 3.5, exact = FALSE)
cat(sprintf("OneSampleWilcox: V=%.6f p=%.6f\n", w1$statistic, w1$p.value))

cat("\n[Two-Sample Student & Welch & Mann-Whitney]\n")
g1 <- sw[sp == "versicolor"]
g2 <- sw[sp == "virginica"]
ts <- t.test(g1, g2, var.equal = TRUE)
tw <- t.test(g1, g2, var.equal = FALSE)
mw <- wilcox.test(g1, g2, exact = FALSE)
vf <- var.test(g1, g2)
cat(sprintf("StudentT: t=%.6f df=%.0f p=%.6f ci=[%.6f, %.6f]\n", ts$statistic, ts$parameter, ts$p.value, ts$conf.int[1], ts$conf.int[2]))
cat(sprintf("WelchT: t=%.6f df=%.4f p=%.6f ci=[%.6f, %.6f]\n", tw$statistic, tw$parameter, tw$p.value, tw$conf.int[1], tw$conf.int[2]))
cat(sprintf("MannWhitney: W=%.6f p=%.6f\n", mw$statistic, mw$p.value))
cat(sprintf("VarF: F=%.6f df1=%.0f df2=%.0f p=%.6f\n", vf$statistic, vf$parameter[1], vf$parameter[2], vf$p.value))

cat("\n[Paired t & Wilcoxon (sleep)]\n")
s1 <- sleep$extra[sleep$group == 2]
s2 <- sleep$extra[sleep$group == 1]
pt <- t.test(s1, s2, paired = TRUE)
pw <- wilcox.test(s1, s2, paired = TRUE, exact = FALSE)
cat(sprintf("PairedT: t=%.6f df=%.0f p=%.6f ci=[%.6f, %.6f]\n", pt$statistic, pt$parameter, pt$p.value, pt$conf.int[1], pt$conf.int[2]))
cat(sprintf("PairedWilcox: V=%.6f p=%.6f\n", pw$statistic, pw$p.value))

cat("\n[ANOVA, Welch ANOVA, Kruskal-Wallis, TukeyHSD]\n")
m <- aov(sw ~ sp)
sm <- summary(m)[[1]]
cat(sprintf("ANOVA: F=%.6f df1=%d df2=%d p=%.12g\n", sm[["F value"]][1], sm$Df[1], sm$Df[2], sm[["Pr(>F)"]][1]))
wa <- oneway.test(sw ~ sp, var.equal = FALSE)
cat(sprintf("WelchANOVA: F=%.6f df1=%.0f df2=%.4f p=%.12g\n", wa$statistic, wa$parameter[1], wa$parameter[2], wa$p.value))
kw <- kruskal.test(sw ~ sp)
cat(sprintf("Kruskal: H=%.6f df=%d p=%.12g\n", kw$statistic, kw$parameter, kw$p.value))
tk <- TukeyHSD(m)$sp
for (rn in rownames(tk)) {
  cat(sprintf("Tukey_%s: diff=%.6f lwr=%.6f upr=%.6f padj=%.10f\n", rn, tk[rn,1], tk[rn,2], tk[rn,3], tk[rn,4]))
}

cat("\n[Chi-Square & Fisher]\n")
mat1 <- matrix(c(38, 14, 11, 51), nrow = 2)
c_y <- chisq.test(mat1, correct = TRUE)
c_n <- chisq.test(mat1, correct = FALSE)
cat(sprintf("Chi2_Yates: X2=%.6f p=%.12g\n", c_y$statistic, c_y$p.value))
cat(sprintf("Chi2_Raw: X2=%.6f p=%.12g\n", c_n$statistic, c_n$p.value))
mat2 <- matrix(c(6, 4, 2, 8), nrow = 2)
fe <- fisher.test(mat2)
cat(sprintf("Fisher: p=%.6f\n", fe$p.value))

cat("\n[Correlations & Regression]\n")
cp <- cor.test(iris$Petal.Length, iris$Petal.Width, method = "pearson")
cs <- cor.test(iris$Petal.Length, iris$Petal.Width, method = "spearman", exact = FALSE)
ck <- cor.test(iris$Petal.Length, iris$Petal.Width, method = "kendall", exact = FALSE)
cat(sprintf("Pearson: r=%.6f t=%.6f p=%.12g ci=[%.6f, %.6f]\n", cp$estimate, cp$statistic, cp$p.value, cp$conf.int[1], cp$conf.int[2]))
cat(sprintf("Spearman: rho=%.6f p=%.12g\n", cs$estimate, cs$p.value))
cat(sprintf("Kendall: tau=%.6f z=%.6f p=%.12g\n", ck$estimate, ck$statistic, ck$p.value))

lm1 <- lm(waiting ~ eruptions, data = faithful)
slm1 <- summary(lm1)
cat(sprintf("SimpleLM: b0=%.6f b1=%.6f se1=%.6f t1=%.6f r2=%.6f F=%.4f\n",
            coef(lm1)[1], coef(lm1)[2], slm1$coefficients[2,2], slm1$coefficients[2,3], slm1$r.squared, slm1$fstatistic[1]))

lm2 <- lm(mpg ~ wt + hp + cyl, data = mtcars)
slm2 <- summary(lm2)
cat(sprintf("MultiLM: b0=%.6f wt=%.6f hp=%.6f cyl=%.6f r2=%.6f adjR2=%.6f F=%.4f\n",
            coef(lm2)[1], coef(lm2)[2], coef(lm2)[3], coef(lm2)[4], slm2$r.squared, slm2$adj.r.squared, slm2$fstatistic[1]))

cat("\n[PCA (iris[,1:4], scale=TRUE)]\n")
pca <- prcomp(iris[, 1:4], scale. = TRUE)
cat(sprintf("PCA_eig: %.6f %.6f %.6f %.6f\n", pca$sdev[1]^2, pca$sdev[2]^2, pca$sdev[3]^2, pca$sdev[4]^2))
