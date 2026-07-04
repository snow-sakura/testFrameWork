"""Python docstring style reference.

Pick ONE style per project and never mix. Detect the existing style before
generating: scan a documented function and match it. Quick tells:
  - Google : indented "Args:" / "Returns:" / "Raises:" section headers.
  - NumPy  : section headers underlined with dashes ("Parameters\\n----------").
  - reST   : inline ":param name:" / ":returns:" / ":raises:" field lists.

Sphinx (autodoc) reads all three; the napoleon extension is required for
Google/NumPy. pdoc and the built-in help() render any of them.
"""


# ---------------------------------------------------------------------------
# GOOGLE STYLE  (most common in modern Python; readable, compact)
# ---------------------------------------------------------------------------
def resolve_permissions_google(user_id: str, include_inherited: bool = True):
    """Resolve a user's permissions from role and team membership.

    Combines role-based grants with team overrides, taking the most
    permissive result. Results are cached for the session. Returns an empty
    set (never None) when the user has no grants.

    Args:
        user_id: The user's unique identifier.
        include_inherited: Whether to fold in grants inherited from parent
            teams. Defaults to True.

    Returns:
        A PermissionSet with grant sources attached for audit logging.

    Raises:
        UserNotFoundError: If ``user_id`` does not exist.
        ServiceError: If the permission backend is unreachable.

    Example:
        >>> perms = resolve_permissions_google("usr_123")
        >>> perms.has("billing:write")
        True
    """


# ---------------------------------------------------------------------------
# NUMPY STYLE  (common in scientific / data libraries; verbose, scannable)
# ---------------------------------------------------------------------------
def resolve_permissions_numpy(user_id, include_inherited=True):
    """Resolve a user's permissions from role and team membership.

    Combines role-based grants with team overrides, taking the most
    permissive result.

    Parameters
    ----------
    user_id : str
        The user's unique identifier.
    include_inherited : bool, optional
        Whether to fold in grants inherited from parent teams
        (default is True).

    Returns
    -------
    PermissionSet
        Resolved permissions with grant sources attached.

    Raises
    ------
    UserNotFoundError
        If `user_id` does not exist.
    ServiceError
        If the permission backend is unreachable.

    Examples
    --------
    >>> perms = resolve_permissions_numpy("usr_123")
    >>> perms.has("billing:write")
    True
    """


# ---------------------------------------------------------------------------
# reST / SPHINX STYLE  (native Sphinx field lists; no napoleon needed)
# ---------------------------------------------------------------------------
def resolve_permissions_rest(user_id, include_inherited=True):
    """Resolve a user's permissions from role and team membership.

    Combines role-based grants with team overrides, taking the most
    permissive result.

    :param user_id: The user's unique identifier.
    :type user_id: str
    :param include_inherited: Fold in inherited grants. Defaults to True.
    :type include_inherited: bool
    :returns: Resolved permissions with grant sources attached.
    :rtype: PermissionSet
    :raises UserNotFoundError: If ``user_id`` does not exist.
    :raises ServiceError: If the permission backend is unreachable.
    """


# ---------------------------------------------------------------------------
# CLASS + MODULE-ATTRIBUTE conventions (Google style shown)
# ---------------------------------------------------------------------------
class PermissionResolver:
    """Resolve and cache permission sets for the lifetime of a session.

    Instantiate once per request scope; not thread-safe. Share the underlying
    cache via the ``cache`` argument to reuse results across resolvers.

    Attributes:
        cache: The backing LRU cache mapping user id -> PermissionSet.
        ttl_seconds: How long a cached entry stays valid.
    """

    #: Default cache time-to-live in seconds (module/class constant docstring).
    DEFAULT_TTL: int = 300

    def __init__(self, cache, ttl_seconds: int = DEFAULT_TTL):
        """Initialize the resolver.

        Args:
            cache: An object exposing ``get``/``set``.
            ttl_seconds: Entry lifetime; must be positive.
        """
